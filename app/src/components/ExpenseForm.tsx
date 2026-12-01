import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { localDateTime } from "../lib/format";
import type { Category, Expense, ExpenseInput } from "../types";
import { Icon } from "./Icon";
import { Modal } from "./Modal";

interface ExpenseFormProps {
  categories: Category[];
  expense: Expense | null;
  onClose: () => void;
  onSave: (input: ExpenseInput, id?: string) => Promise<void>;
}

function parseAmount(value: string): number | null {
  const normalized = value.trim().replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
    return null;
  }
  return Math.round(Number(normalized) * 100);
}

export function ExpenseForm({
  categories,
  expense,
  onClose,
  onSave,
}: ExpenseFormProps) {
  const primaryCategories = useMemo(
    () => categories.filter((category) => !category.parentId),
    [categories],
  );
  const initialPrimary =
    expense?.primaryCategoryId ?? primaryCategories[0]?.id ?? "";
  const [primaryId, setPrimaryId] = useState(initialPrimary);
  const secondaryCategories = useMemo(
    () => categories.filter((category) => category.parentId === primaryId),
    [categories, primaryId],
  );
  const [secondaryId, setSecondaryId] = useState(
    expense?.secondaryCategoryId ?? secondaryCategories[0]?.id ?? "",
  );
  const [amount, setAmount] = useState(
    expense ? (expense.amountCents / 100).toFixed(2) : "",
  );
  const [occurredAt, setOccurredAt] = useState(
    expense?.occurredAt ?? localDateTime(),
  );
  const [note, setNote] = useState(expense?.note ?? "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const amountRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => amountRef.current?.focus(), 80);
    return () => window.clearTimeout(timer);
  }, []);

  function selectPrimary(id: string) {
    setPrimaryId(id);
    const firstSecondary = categories.find(
      (category) => category.parentId === id,
    );
    setSecondaryId(firstSecondary?.id ?? "");
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    const amountCents = parseAmount(amount);
    if (!amountCents || amountCents <= 0) {
      setError("请输入大于 0 且最多两位小数的金额");
      amountRef.current?.focus();
      return;
    }
    if (!primaryId || !secondaryId) {
      setError("请选择完整的两级分类");
      return;
    }
    if (!occurredAt) {
      setError("请选择支出时间");
      return;
    }
    if (note.length > 200) {
      setError("备注不能超过 200 个字");
      return;
    }

    setSaving(true);
    try {
      await onSave(
        {
          amountCents,
          occurredAt,
          primaryCategoryId: primaryId,
          secondaryCategoryId: secondaryId,
          note,
        },
        expense?.id,
      );
    } catch (saveError) {
      setError(String(saveError));
      setSaving(false);
    }
  }

  return (
    <Modal
      title={expense ? "编辑这笔支出" : "记一笔"}
      eyebrow={expense ? "修正账目" : "快速记录"}
      onClose={onClose}
    >
      <form className="expense-form" onSubmit={handleSubmit}>
        <label className="amount-field">
          <span>支出金额</span>
          <div className="amount-input-wrap">
            <span className="currency-symbol">¥</span>
            <input
              ref={amountRef}
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              inputMode="decimal"
              placeholder="0.00"
              aria-label="支出金额"
            />
            <span className="currency-code">CNY</span>
          </div>
        </label>

        <div className="form-grid">
          <label className="field">
            <span>一级分类</span>
            <div className="select-wrap">
              <select
                value={primaryId}
                onChange={(event) => selectPrimary(event.target.value)}
              >
                {primaryCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
              <Icon name="chevron-right" size={16} />
            </div>
          </label>
          <label className="field">
            <span>二级分类</span>
            <div className="select-wrap">
              <select
                value={secondaryId}
                onChange={(event) => setSecondaryId(event.target.value)}
              >
                {secondaryCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
              <Icon name="chevron-right" size={16} />
            </div>
          </label>
        </div>

        <label className="field">
          <span>支出时间</span>
          <input
            type="datetime-local"
            value={occurredAt}
            onChange={(event) => setOccurredAt(event.target.value)}
          />
        </label>

        <label className="field">
          <span>
            备注 <small>可选</small>
          </span>
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="例如：公司附近的面馆"
            maxLength={200}
            rows={3}
          />
          <small className="field-counter">{note.length}/200</small>
        </label>

        {error && <p className="form-error">{error}</p>}

        <footer className="form-actions">
          <button type="button" className="button button--ghost" onClick={onClose}>
            取消
          </button>
          <button type="submit" className="button button--primary" disabled={saving}>
            {saving ? "正在保存…" : expense ? "保存修改" : "保存这笔"}
          </button>
        </footer>
      </form>
    </Modal>
  );
}
