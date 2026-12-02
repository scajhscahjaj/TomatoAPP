import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ExpenseForm } from "./ExpenseForm";
import { categories, makeExpense } from "../test/fixtures";

function fillValidAmount() {
  fireEvent.change(screen.getByLabelText("支出金额"), {
    target: { value: "12.34" },
  });
}

describe("ExpenseForm", () => {
  it("新增支出时提交用户填写的完整内容", () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <ExpenseForm
        categories={categories}
        expense={null}
        onClose={vi.fn()}
        onSave={onSave}
      />,
    );

    fireEvent.change(screen.getByLabelText("支出金额"), {
      target: { value: "12,34" },
    });
    fireEvent.change(screen.getByLabelText("二级分类"), {
      target: { value: "food.lunch" },
    });
    fireEvent.change(screen.getByLabelText(/备注/), {
      target: { value: "  午饭  " },
    });
    fireEvent.click(screen.getByRole("button", { name: "保存这笔" }));

    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        amountCents: 1_234,
        primaryCategoryId: "food",
        secondaryCategoryId: "food.lunch",
        note: "  午饭  ",
        occurredAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/),
      }),
      undefined,
    );
  });

  it("编辑支出时预填原内容并提交原编号", () => {
    const expense = makeExpense();
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <ExpenseForm
        categories={categories}
        expense={expense}
        onClose={vi.fn()}
        onSave={onSave}
      />,
    );

    expect(screen.getByLabelText("支出金额")).toHaveValue("12.50");
    expect(screen.getByLabelText(/备注/)).toHaveValue("面馆");
    fireEvent.change(screen.getByLabelText("支出金额"), {
      target: { value: "20.00" },
    });
    fireEvent.click(screen.getByRole("button", { name: "保存修改" }));

    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        amountCents: 2_000,
        primaryCategoryId: "food",
        secondaryCategoryId: "food.lunch",
      }),
      "expense-1",
    );
  });

  it("切换一级分类时自动选择该分类的第一个二级分类", () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <ExpenseForm
        categories={categories}
        expense={null}
        onClose={vi.fn()}
        onSave={onSave}
      />,
    );

    fillValidAmount();
    fireEvent.change(screen.getByLabelText("一级分类"), {
      target: { value: "transport" },
    });
    fireEvent.click(screen.getByRole("button", { name: "保存这笔" }));

    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        primaryCategoryId: "transport",
        secondaryCategoryId: "transport.taxi",
      }),
      undefined,
    );
  });

  it.each(["", "0", "1.234", "abc", "1,2,3"])(
    "拒绝无效金额 %s",
    (amount) => {
      const onSave = vi.fn();
      render(
        <ExpenseForm
          categories={categories}
          expense={null}
          onClose={vi.fn()}
          onSave={onSave}
        />,
      );

      fireEvent.change(screen.getByLabelText("支出金额"), {
        target: { value: amount },
      });
      fireEvent.click(screen.getByRole("button", { name: "保存这笔" }));

      expect(
        screen.getByText("请输入大于 0 且最多两位小数的金额"),
      ).toBeInTheDocument();
      expect(onSave).not.toHaveBeenCalled();
    },
  );

  it("没有可用分类时拒绝保存", () => {
    const onSave = vi.fn();
    render(
      <ExpenseForm
        categories={[]}
        expense={null}
        onClose={vi.fn()}
        onSave={onSave}
      />,
    );

    fillValidAmount();
    fireEvent.click(screen.getByRole("button", { name: "保存这笔" }));

    expect(screen.getByText("请选择完整的两级分类")).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
  });

  it("没有支出时间时拒绝保存", () => {
    const onSave = vi.fn();
    const { container } = render(
      <ExpenseForm
        categories={categories}
        expense={null}
        onClose={vi.fn()}
        onSave={onSave}
      />,
    );

    fillValidAmount();
    fireEvent.change(container.querySelector('input[type="datetime-local"]')!, {
      target: { value: "" },
    });
    fireEvent.click(screen.getByRole("button", { name: "保存这笔" }));

    expect(screen.getByText("请选择支出时间")).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
  });

  it("备注超过 200 字时拒绝保存", () => {
    const onSave = vi.fn();
    render(
      <ExpenseForm
        categories={categories}
        expense={null}
        onClose={vi.fn()}
        onSave={onSave}
      />,
    );

    fillValidAmount();
    fireEvent.change(screen.getByLabelText(/备注/), {
      target: { value: "备".repeat(201) },
    });
    fireEvent.click(screen.getByRole("button", { name: "保存这笔" }));

    expect(screen.getByText("备注不能超过 200 个字")).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
  });

  it("保存失败时向用户显示错误", async () => {
    const onSave = vi.fn().mockRejectedValue("保存失败");
    render(
      <ExpenseForm
        categories={categories}
        expense={null}
        onClose={vi.fn()}
        onSave={onSave}
      />,
    );

    fillValidAmount();
    fireEvent.click(screen.getByRole("button", { name: "保存这笔" }));

    expect(await screen.findByText("保存失败")).toBeInTheDocument();
  });

  it("点击取消请求关闭窗口", () => {
    const onClose = vi.fn();
    render(
      <ExpenseForm
        categories={categories}
        expense={null}
        onClose={onClose}
        onSave={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "取消" }));

    expect(onClose).toHaveBeenCalledOnce();
  });
});
