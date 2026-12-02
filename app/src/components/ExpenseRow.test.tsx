import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ExpenseRow } from "./ExpenseRow";
import { makeExpense } from "../test/fixtures";

describe("ExpenseRow", () => {
  it("展示分类、备注、时间和金额", () => {
    render(
      <ExpenseRow
        expense={makeExpense()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    expect(screen.getByText("午餐")).toBeInTheDocument();
    expect(screen.getByText("餐饮")).toBeInTheDocument();
    expect(screen.getByText("面馆 · 12:30")).toBeInTheDocument();
    expect(screen.getByText("¥12.50")).toBeInTheDocument();
  });

  it("没有备注时显示明确占位文字", () => {
    render(
      <ExpenseRow
        expense={makeExpense({ note: "", occurredAt: "2026-12-01T09:05" })}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    expect(screen.getByText("没有备注 · 09:05")).toBeInTheDocument();
  });

  it("点击整行主体请求编辑这笔支出", () => {
    const expense = makeExpense();
    const onEdit = vi.fn();
    render(<ExpenseRow expense={expense} onEdit={onEdit} onDelete={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "编辑午餐支出" }));

    expect(onEdit).toHaveBeenCalledWith(expense);
  });

  it("点击编辑图标请求编辑这笔支出", () => {
    const expense = makeExpense();
    const onEdit = vi.fn();
    render(<ExpenseRow expense={expense} onEdit={onEdit} onDelete={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "编辑" }));

    expect(onEdit).toHaveBeenCalledWith(expense);
  });

  it("点击删除图标请求删除这笔支出", () => {
    const expense = makeExpense();
    const onDelete = vi.fn();
    render(<ExpenseRow expense={expense} onEdit={vi.fn()} onDelete={onDelete} />);

    fireEvent.click(screen.getByRole("button", { name: "删除" }));

    expect(onDelete).toHaveBeenCalledWith(expense);
  });

  it("紧凑模式增加对应样式", () => {
    const { container } = render(
      <ExpenseRow
        expense={makeExpense()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        compact
      />,
    );

    expect(container.querySelector(".expense-row--compact")).toBeInTheDocument();
  });
});
