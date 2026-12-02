import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  categoryTotals,
  currentMonth,
  dateKey,
  formatAmount,
  formatCurrency,
  formatDate,
  formatTime,
  groupByDate,
  localDateTime,
  monthLabel,
  secondaryTotals,
  shortMonthLabel,
  shiftMonth,
  todayKey,
  transactionId,
} from "./format";
import { categories, makeExpense } from "../test/fixtures";

describe("金额格式化", () => {
  it("把分转换成人民币金额", () => {
    expect(formatCurrency(1_234)).toBe("¥12.34");
  });

  it("零金额也显示两位小数", () => {
    expect(formatCurrency(0)).toBe("¥0.00");
  });

  it("汇总金额使用千位分隔符", () => {
    expect(formatAmount(123_456)).toBe("1,234.56");
  });

  it("整数汇总金额不强制显示小数", () => {
    expect(formatAmount(120_000)).toBe("1,200");
  });
});

describe("月份和日期处理", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 2, 9, 5));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("根据当前时间生成账本月份", () => {
    expect(currentMonth()).toBe("2026-12");
  });

  it("根据当前时间生成 datetime-local 格式", () => {
    expect(localDateTime()).toBe("2026-12-02T09:05");
  });

  it("格式化指定的本地日期时间", () => {
    expect(localDateTime(new Date(2026, 0, 5, 7, 9))).toBe("2026-01-05T07:09");
  });

  it("向前跨年切换月份", () => {
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
  });

  it("向后跨年切换月份", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
  });

  it("生成完整中文月份标题", () => {
    expect(monthLabel("2026-09")).toBe("2026 年 9 月");
  });

  it("生成简短中文月份标题", () => {
    expect(shortMonthLabel("2026-09")).toBe("2026年9月");
  });

  it("格式化日期时包含月份和日期", () => {
    expect(formatDate("2026-12-01T12:30")).toContain("12月1日");
  });

  it("无法解析日期时保留原始日期部分", () => {
    expect(formatDate("not-a-date")).toBe("not-a-date");
  });

  it("只提取支出时间", () => {
    expect(formatTime("2026-12-01T12:30")).toBe("12:30");
  });

  it("提取日期键", () => {
    expect(dateKey("2026-12-01T12:30")).toBe("2026-12-01");
  });

  it("根据当前时间生成今天日期键", () => {
    expect(todayKey()).toBe("2026-12-02");
  });
});

describe("支出分组与统计", () => {
  it("按日期分组并保持账本顺序", () => {
    const groups = groupByDate([
      makeExpense({ id: "1", occurredAt: "2026-12-02T12:00" }),
      makeExpense({ id: "2", occurredAt: "2026-12-02T09:00" }),
      makeExpense({ id: "3", occurredAt: "2026-12-01T18:00" }),
    ]);

    expect([...groups.keys()]).toEqual(["2026-12-02", "2026-12-01"]);
    expect(groups.get("2026-12-02")?.map((expense) => expense.id)).toEqual([
      "1",
      "2",
    ]);
  });

  it("按一级分类汇总并让金额最高的分类排在最前", () => {
    const totals = categoryTotals([
      makeExpense({ id: "1", amountCents: 1_000 }),
      makeExpense({ id: "2", amountCents: 2_000 }),
      makeExpense({
        id: "3",
        amountCents: 500,
        primaryCategoryId: "transport",
        primaryCategoryName: "交通",
      }),
    ]);

    expect([...totals.entries()]).toEqual([
      ["food", 3_000],
      ["transport", 500],
    ]);
  });

  it("没有支出时返回空分类汇总", () => {
    expect(categoryTotals([])).toEqual(new Map());
  });

  it("只汇总指定一级分类下的二级分类", () => {
    const totals = secondaryTotals(
      [
        makeExpense({ id: "1", amountCents: 1_000 }),
        makeExpense({ id: "2", amountCents: 2_000 }),
        makeExpense({
          id: "3",
          amountCents: 500,
          primaryCategoryId: "transport",
          secondaryCategoryId: "transport.taxi",
          primaryCategoryName: "交通",
          secondaryCategoryName: "打车",
        }),
      ],
      "food",
    );

    expect([...totals.entries()]).toEqual([["food.lunch", 3_000]]);
  });

  it("二级分类汇总在金额相同时保持原有顺序", () => {
    const totals = secondaryTotals(
      [
        makeExpense({
          id: "1",
          amountCents: 500,
          secondaryCategoryId: "food.breakfast",
          secondaryCategoryName: "早餐",
        }),
        makeExpense({ id: "2", amountCents: 500 }),
      ],
      "food",
    );

    expect([...totals.entries()]).toEqual([
      ["food.breakfast", 500],
      ["food.lunch", 500],
    ]);
  });
});

describe("分类查找", () => {
  it("按编号找到分类", () => {
    expect(transactionId(categories, "food.lunch")?.name).toBe("午餐");
  });

  it("分类不存在时返回 undefined", () => {
    expect(transactionId(categories, "missing")).toBeUndefined();
  });
});
