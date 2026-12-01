import { formatCurrency, formatTime } from "../lib/format";
import type { Expense } from "../types";
import { Icon } from "./Icon";

interface ExpenseRowProps {
  expense: Expense;
  onEdit: (expense: Expense) => void;
  onDelete: (expense: Expense) => void;
  compact?: boolean;
}

export function ExpenseRow({
  expense,
  onEdit,
  onDelete,
  compact = false,
}: ExpenseRowProps) {
  return (
    <article className={`expense-row${compact ? " expense-row--compact" : ""}`}>
      <div className={`category-token token-${expense.primaryCategoryId}`}>
        <Icon name={expense.secondaryIcon} size={21} />
      </div>
      <button
        type="button"
        className="expense-row-main"
        onClick={() => onEdit(expense)}
        aria-label={`编辑${expense.secondaryCategoryName}支出`}
      >
        <span className="expense-row-title">
          <strong>{expense.secondaryCategoryName}</strong>
          <span>{expense.primaryCategoryName}</span>
        </span>
        <span className="expense-row-note">
          {expense.note || "没有备注"} · {formatTime(expense.occurredAt)}
        </span>
      </button>
      <strong className="expense-row-amount">
        {formatCurrency(expense.amountCents)}
      </strong>
      <div className="expense-row-actions">
        <button
          type="button"
          className="icon-button icon-button--ghost"
          onClick={() => onEdit(expense)}
          aria-label="编辑"
        >
          <Icon name="edit" size={17} />
        </button>
        <button
          type="button"
          className="icon-button icon-button--ghost danger-hover"
          onClick={() => onDelete(expense)}
          aria-label="删除"
        >
          <Icon name="trash" size={17} />
        </button>
      </div>
    </article>
  );
}
