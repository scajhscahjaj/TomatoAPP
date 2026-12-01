import { useMemo, useState } from "react";
import {
  categoryTotals,
  formatAmount,
  formatCurrency,
  secondaryTotals,
} from "../lib/format";
import type { Category, Expense } from "../types";
import { Icon } from "../components/Icon";
import { MonthSwitcher } from "../components/MonthSwitcher";

interface StatsPageProps {
  month: string;
  categories: Category[];
  expenses: Expense[];
  onMonthChange: (month: string) => void;
  onAdd: () => void;
}

export function StatsPage({
  month,
  categories,
  expenses,
  onMonthChange,
  onAdd,
}: StatsPageProps) {
  const [requestedCategoryId, setRequestedCategoryId] = useState("");
  const totals = useMemo(() => categoryTotals(expenses), [expenses]);
  const total = expenses.reduce((sum, expense) => sum + expense.amountCents, 0);
  const firstCategoryId = [...totals.keys()][0] ?? "";
  const selectedCategoryId = totals.has(requestedCategoryId)
    ? requestedCategoryId
    : firstCategoryId;
  const selectedCategory = categories.find(
    (category) => category.id === selectedCategoryId,
  );
  const childTotals = secondaryTotals(expenses, selectedCategoryId);
  const largest = [...totals.entries()][0];
  const largestCategory = categories.find(
    (category) => category.id === largest?.[0],
  );

  return (
    <div className="page stats-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">月度洞察</p>
          <h1>把花销看清，才好做下一次选择。</h1>
        </div>
        <MonthSwitcher month={month} onChange={onMonthChange} />
      </div>

      {expenses.length ? (
        <>
          <div className="stats-summary-grid">
            <section className="stats-total-card">
              <p>本月总支出</p>
              <strong>¥{formatAmount(total)}</strong>
              <span>{expenses.length} 笔记录</span>
              <div className="stats-total-mark">
                <Icon name="trend" size={28} />
              </div>
            </section>
            <section className="top-category-card">
              <p>占比最高分类</p>
              <div className={`large-category-token color-bg-${largestCategory?.id ?? "other"}`}>
                <Icon name={largestCategory?.icon ?? "more"} size={25} />
              </div>
              <div>
                <strong>{largestCategory?.name ?? "其他"}</strong>
                <span>
                  {formatCurrency(largest?.[1] ?? 0)} ·{" "}
                  {total ? Math.round(((largest?.[1] ?? 0) / total) * 100) : 0}%
                </span>
              </div>
            </section>
          </div>

          <div className="stats-layout">
            <section className="panel category-breakdown">
              <div className="panel-heading">
                <div>
                  <p className="eyebrow">一级分类</p>
                  <h2>按大类看支出</h2>
                </div>
              </div>
              <div className="breakdown-list">
                {[...totals.entries()].map(([categoryId, amount]) => {
                  const category = categories.find(
                    (item) => item.id === categoryId,
                  );
                  const percent = total ? (amount / total) * 100 : 0;
                  return (
                    <button
                      type="button"
                      className={`breakdown-row${
                        selectedCategoryId === categoryId ? " is-selected" : ""
                      }`}
                      key={categoryId}
                      onClick={() => setRequestedCategoryId(categoryId)}
                    >
                      <div className={`category-token token-${categoryId}`}>
                        <Icon name={category?.icon ?? "more"} size={21} />
                      </div>
                      <div className="breakdown-main">
                        <div>
                          <strong>{category?.name ?? "其他"}</strong>
                          <span>
                            {formatCurrency(amount)} · {Math.round(percent)}%
                          </span>
                        </div>
                        <div className="progress-track">
                          <div
                            className={`progress-fill color-bg-${categoryId}`}
                            style={{ width: `${Math.max(2, percent)}%` }}
                          />
                        </div>
                      </div>
                      <Icon name="chevron-right" size={17} />
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="panel secondary-breakdown">
              <div className="secondary-heading">
                <div>
                  <p className="eyebrow">二级分类</p>
                  <h2>{selectedCategory?.name ?? "分类"}明细</h2>
                </div>
                <span>{formatCurrency(totals.get(selectedCategoryId) ?? 0)}</span>
              </div>
              <div className="donut-wrap">
                <div
                  className={`donut color-donut-${selectedCategoryId}`}
                  style={{
                    background:
                      "conic-gradient(var(--category-color) 0 72%, #ebe8df 72% 100%)",
                  }}
                >
                  <div>
                    <strong>
                      {childTotals.size}
                      <small>类</small>
                    </strong>
                  </div>
                </div>
              </div>
              <div className="secondary-list">
                {[...childTotals.entries()].map(([categoryId, amount]) => {
                  const category = categories.find(
                    (item) => item.id === categoryId,
                  );
                  const categoryAmount = totals.get(selectedCategoryId) ?? 0;
                  const percent = categoryAmount
                    ? Math.round((amount / categoryAmount) * 100)
                    : 0;
                  return (
                    <div key={categoryId}>
                      <span>
                        <i className={`category-dot color-${selectedCategoryId}`} />
                        {category?.name ?? "其他"}
                      </span>
                      <strong>{formatCurrency(amount)}</strong>
                      <em>{percent}%</em>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </>
      ) : (
        <div className="empty-state panel empty-state--large">
          <span className="empty-icon">
            <Icon name="chart" size={28} />
          </span>
          <h3>还没有可以分析的数据</h3>
          <p>记录几笔支出后，这里会按一级和二级分类展示占比。</p>
          <button type="button" className="button button--soft" onClick={onAdd}>
            去记一笔
          </button>
        </div>
      )}
    </div>
  );
}
