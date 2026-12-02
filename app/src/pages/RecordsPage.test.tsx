import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { RecordsPage } from "./RecordsPage";
import { categories, makeExpense } from "../test/fixtures";

const expenses = [
  makeExpense({ id: "lunch", note: "面馆" }),
  makeExpense({
    id: "breakfast",
    amountCents: 750,
    secondaryCategoryId: "food.breakfast",
    secondaryCategoryName: "早餐",
    note: "豆浆",
  }),
  makeExpense({
    id: "taxi",
    amountCents: 500,
    occurredAt: "2026-12-02T09:00",
    primaryCategoryId: "transport",
    secondaryCategoryId: "transport.taxi",
    primaryCategoryName: "交通",
    secondaryCategoryName: "打车",
    note: "回家",
  }),
];

function renderRecords(
  overrides: Partial<React.ComponentProps<typeof RecordsPage>> = {},
) {
  return render(
    <RecordsPage
      month="2026-12"
      categories={categories}
      expenses={expenses}
      onMonthChange={vi.fn()}
      onAdd={vi.fn()}
      onEdit={vi.fn()}
      onDelete={vi.fn()}
      {...overrides}
    />,
  );
}

describe("RecordsPage", () => {
  it("显示全部记录数量和合计金额", () => {
    renderRecords();

    expect(screen.getByText("3 笔")).toBeInTheDocument();
    expect(screen.getByText("¥25.00")).toBeInTheDocument();
  });

  it("按备注搜索支出", () => {
    renderRecords();

    fireEvent.change(screen.getByLabelText("搜索支出"), {
      target: { value: "面馆" },
    });

    expect(
      screen.getByRole("button", { name: "编辑午餐支出" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "编辑打车支出" }),
    ).not.toBeInTheDocument();
  });

  it("按分类名称搜索支出", () => {
    renderRecords();

    fireEvent.change(screen.getByLabelText("搜索支出"), {
      target: { value: "交通" },
    });

    expect(
      screen.getByRole("button", { name: "编辑打车支出" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "编辑午餐支出" }),
    ).not.toBeInTheDocument();
  });

  it("按金额搜索支出", () => {
    renderRecords();

    fireEvent.change(screen.getByLabelText("搜索支出"), {
      target: { value: "5.00" },
    });

    expect(
      screen.getByRole("button", { name: "编辑打车支出" }),
    ).toBeInTheDocument();
    expect(screen.getByText("1 笔")).toBeInTheDocument();
  });

  it("选择一级和二级分类后组合筛选", () => {
    renderRecords();

    const secondary = screen.getByLabelText("按二级分类筛选");
    expect(secondary).toBeDisabled();

    fireEvent.change(screen.getByLabelText("按一级分类筛选"), {
      target: { value: "food" },
    });
    expect(secondary).toBeEnabled();
    fireEvent.change(secondary, { target: { value: "food.lunch" } });

    expect(
      screen.getByRole("button", { name: "编辑午餐支出" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "编辑早餐支出" }),
    ).not.toBeInTheDocument();
  });

  it("清除筛选后恢复全部记录", () => {
    renderRecords();

    fireEvent.change(screen.getByLabelText("搜索支出"), {
      target: { value: "面馆" },
    });
    fireEvent.click(screen.getByRole("button", { name: "清除筛选" }));

    expect(screen.getByText("3 笔")).toBeInTheDocument();
    expect(screen.getByLabelText("搜索支出")).toHaveValue("");
  });

  it("搜索无结果时显示专用空状态", () => {
    renderRecords();

    fireEvent.change(screen.getByLabelText("搜索支出"), {
      target: { value: "不存在" },
    });

    expect(screen.getByText("没有符合条件的记录")).toBeInTheDocument();
    expect(
      screen.getAllByRole("button", { name: "清除筛选" }),
    ).toHaveLength(2);
  });

  it("整月无记录时可开始记第一笔", () => {
    const onAdd = vi.fn();
    renderRecords({ expenses: [], onAdd });

    expect(screen.getByText("这个月还是空白")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "记下第一笔" }));
    expect(onAdd).toHaveBeenCalledOnce();
  });
});
