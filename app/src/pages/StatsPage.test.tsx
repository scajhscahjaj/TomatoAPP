import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { StatsPage } from "./StatsPage";
import { categories, makeExpense } from "../test/fixtures";

const expenses = [
  makeExpense({ id: "lunch", amountCents: 1_250 }),
  makeExpense({
    id: "breakfast",
    amountCents: 750,
    secondaryCategoryId: "food.breakfast",
    secondaryCategoryName: "早餐",
  }),
  makeExpense({
    id: "taxi",
    amountCents: 500,
    primaryCategoryId: "transport",
    secondaryCategoryId: "transport.taxi",
    primaryCategoryName: "交通",
    secondaryCategoryName: "打车",
  }),
];

function renderStats(
  overrides: Partial<React.ComponentProps<typeof StatsPage>> = {},
) {
  return render(
    <StatsPage
      month="2026-12"
      categories={categories}
      expenses={expenses}
      onMonthChange={vi.fn()}
      onAdd={vi.fn()}
      {...overrides}
    />,
  );
}

describe("StatsPage", () => {
  it("没有支出时显示空状态并可前往记账", () => {
    const onAdd = vi.fn();
    renderStats({ expenses: [], onAdd });

    expect(screen.getByText("还没有可以分析的数据")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "去记一笔" }));
    expect(onAdd).toHaveBeenCalledOnce();
  });

  it("显示本月总支出和记录数量", () => {
    renderStats();

    expect(screen.getByText("¥25")).toBeInTheDocument();
    expect(screen.getByText("3 笔记录")).toBeInTheDocument();
  });

  it("显示金额最高的一级分类及占比", () => {
    const { container } = renderStats();

    expect(screen.getByText("占比最高分类")).toBeInTheDocument();
    expect(container.querySelector(".top-category-card")).toHaveTextContent(
      "餐饮",
    );
    expect(container.querySelector(".top-category-card")).toHaveTextContent(
      "¥20.00",
    );
    expect(container.querySelector(".top-category-card")).toHaveTextContent(
      "80%",
    );
  });

  it("默认展示金额最高分类的二级明细", () => {
    const { container } = renderStats();

    expect(
      screen.getByRole("heading", { name: "餐饮明细" }),
    ).toBeInTheDocument();
    expect(container.querySelector(".donut strong")).toHaveTextContent("2类");
    expect(screen.getByText("63%")).toBeInTheDocument();
    expect(screen.getByText("38%")).toBeInTheDocument();
  });

  it("点击其他一级分类后切换二级明细", () => {
    renderStats();

    fireEvent.click(screen.getByRole("button", { name: /交通/ }));

    expect(
      screen.getByRole("heading", { name: "交通明细" }),
    ).toBeInTheDocument();
    expect(screen.getByText("打车")).toBeInTheDocument();
    expect(screen.getByText("100%")).toBeInTheDocument();
  });

  it("点击月份切换控件时通知页面", () => {
    const onMonthChange = vi.fn();
    renderStats({ onMonthChange });

    fireEvent.click(screen.getByRole("button", { name: "下个月" }));

    expect(onMonthChange).toHaveBeenCalledWith("2027-01");
  });
});
