import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HomePage } from "./HomePage";
import { categories, makeExpense } from "../test/fixtures";

const expenses = [
  makeExpense({
    id: "today",
    occurredAt: "2026-12-02T08:30",
    note: "今天早餐",
  }),
  makeExpense({
    id: "yesterday",
    amountCents: 500,
    occurredAt: "2026-12-01T18:00",
    primaryCategoryId: "transport",
    secondaryCategoryId: "transport.taxi",
    primaryCategoryName: "交通",
    secondaryCategoryName: "打车",
    note: "昨天打车",
  }),
];

function renderHome(
  overrides: Partial<React.ComponentProps<typeof HomePage>> = {},
) {
  return render(
    <HomePage
      month="2026-12"
      categories={categories}
      expenses={expenses}
      onMonthChange={vi.fn()}
      onAdd={vi.fn()}
      onEdit={vi.fn()}
      onDelete={vi.fn()}
      onShowRecords={vi.fn()}
      {...overrides}
    />,
  );
}

describe("HomePage", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 2, 9, 5));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("显示本月总支出和笔数", () => {
    const { container } = renderHome();

    expect(container.querySelector(".hero-amount")).toHaveTextContent("¥17.5");
    expect(screen.getByText("2 笔")).toBeInTheDocument();
  });

  it("显示花销最高的一级分类", () => {
    renderHome();

    expect(
      screen.getByText("共 2 笔，花得最多的是餐饮"),
    ).toBeInTheDocument();
  });

  it("只把今天的支出计入今日支出", () => {
    renderHome();

    expect(screen.getByText("今日支出")).toBeInTheDocument();
    expect(screen.getAllByText("¥12.50").length).toBeGreaterThan(0);
  });

  it("计算平均每笔支出", () => {
    renderHome();

    expect(screen.getByText("平均每笔")).toBeInTheDocument();
    expect(screen.getByText("¥8.75")).toBeInTheDocument();
  });

  it("最近记录最多显示五笔", () => {
    renderHome({
      expenses: Array.from({ length: 6 }, (_, index) =>
        makeExpense({ id: String(index), note: `第${index + 1}笔` }),
      ),
    });

    expect(screen.getByText(/^第5笔/)).toBeInTheDocument();
    expect(screen.queryByText(/^第6笔/)).not.toBeInTheDocument();
  });

  it("点击查看全部请求打开明细页", () => {
    const onShowRecords = vi.fn();
    renderHome({ onShowRecords });

    fireEvent.click(screen.getByRole("button", { name: "查看全部" }));

    expect(onShowRecords).toHaveBeenCalledOnce();
  });

  it("没有记录时提供记账入口", () => {
    const onAdd = vi.fn();
    renderHome({ expenses: [], onAdd });

    expect(screen.getByText("这个月还没有记录")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "记下第一笔" }));
    expect(onAdd).toHaveBeenCalledOnce();
  });
});
