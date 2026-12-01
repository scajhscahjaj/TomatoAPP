import { useEffect, useMemo, useState } from "react";
import {
  formatCurrency,
  formatDate,
  groupByDate,
  monthLabel,
} from "../lib/format";
import type { Category, Expense } from "../types";
import { ExpenseRow } from "../components/ExpenseRow";
import { Icon } from "../components/Icon";
import { MonthSwitcher } from "../components/MonthSwitcher";

interface RecordsPageProps {
  month: string;
  categories: Category[];
  expenses: Expense[];
  onMonthChange: (month: string) => void;
  onAdd: () => void;
  onEdit: (expense: Expense) => void;
  onDelete: (expense: Expense) => void;
}

export function RecordsPage({
  month,
  categories,
  expenses,
  onMonthChange,
  onAdd,
  onEdit,
  onDelete,
}: RecordsPageProps) {
  const primaryCategories = categories.filter((category) => !category.parentId);
  const [search, setSearch] = useState("");
  const [primaryId, setPrimaryId] = useState("");
  const [secondaryId, setSecondaryId] = useState("");
  const secondaryCategories = categories.filter(
    (category) => category.parentId === primaryId,
  );

  useEffect(() => {
    setSecondaryId("");
  }, [primaryId]);

  const filtered = useMemo(() => {
    const keyword = search.trim().toLocaleLowerCase("zh-CN");
    return expenses.filter((expense) => {
      if (primaryId && expense.primaryCategoryId !== primaryId) {
        return false;
      }
      if (secondaryId && expense.secondaryCategoryId !== secondaryId) {
        return false;
      }
      if (!keyword) {
        return true;
      }
      return [
        expense.primaryCategoryName,
        expense.secondaryCategoryName,
        expense.note,
        expense.occurredAt,
        (expense.amountCents / 100).toFixed(2),
      ]
        .join(" ")
        .toLocaleLowerCase("zh-CN")
        .includes(keyword);
    });
  }, [expenses, primaryId, search, secondaryId]);

  const groups = groupByDate(filtered);
  const filteredTotal = filtered.reduce(
    (sum, expense) => sum + expense.amountCents,
    0,
  );
  const filtersActive = Boolean(search || primaryId || secondaryId);

  function clearFilters() {
    setSearch("");
    setPrimaryId("");
    setSecondaryId("");
  }

  return (
    <div className="page records-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">账目明细</p>
          <h1>每一笔支出，都可以找得到。</h1>
        </div>
        <button type="button" className="button button--primary" onClick={onAdd}>
          <Icon name="plus" size={18} />
          记一笔
        </button>
      </div>

      <div className="records-toolbar">
        <MonthSwitcher month={month} onChange={onMonthChange} />
        <div className="result-summary">
          <span>{filtered.length} 笔</span>
          <strong>{formatCurrency(filteredTotal)}</strong>
        </div>
      </div>

      <section className="filter-bar">
        <label className="search-box">
          <Icon name="search" size={18} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="搜索分类、备注、日期或金额"
            aria-label="搜索支出"
          />
        </label>
        <div className="select-wrap filter-select">
          <select
            value={primaryId}
            onChange={(event) => setPrimaryId(event.target.value)}
            aria-label="按一级分类筛选"
          >
            <option value="">全部大类</option>
            {primaryCategories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
          <Icon name="chevron-right" size={15} />
        </div>
        <div className="select-wrap filter-select">
          <select
            value={secondaryId}
            onChange={(event) => setSecondaryId(event.target.value)}
            aria-label="按二级分类筛选"
            disabled={!primaryId}
          >
            <option value="">全部小类</option>
            {secondaryCategories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
          <Icon name="chevron-right" size={15} />
        </div>
        {filtersActive && (
          <button type="button" className="text-button" onClick={clearFilters}>
            清除筛选
          </button>
        )}
      </section>

      <p className="records-context">
        {monthLabel(month)} · {filtersActive ? "筛选结果" : "全部记录"}
      </p>

      {groups.size ? (
        <div className="date-groups">
          {[...groups.entries()].map(([date, items]) => (
            <section className="date-group" key={date}>
              <header>
                <h2>{formatDate(`${date}T00:00`)}</h2>
                <span>
                  {items.length} 笔 ·{" "}
                  {formatCurrency(
                    items.reduce((sum, item) => sum + item.amountCents, 0),
                  )}
                </span>
              </header>
              <div className="expense-list panel">
                {items.map((expense) => (
                  <ExpenseRow
                    key={expense.id}
                    expense={expense}
                    onEdit={onEdit}
                    onDelete={onDelete}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="empty-state panel empty-state--large">
          <span className="empty-icon">
            <Icon name={filtersActive ? "search" : "receipt"} size={28} />
          </span>
          <h3>{filtersActive ? "没有符合条件的记录" : "这个月还是空白"}</h3>
          <p>
            {filtersActive
              ? "换一个关键词或分类试试。"
              : "第一笔记下之后，这里会按日期整理你的支出。"}
          </p>
          <button
            type="button"
            className="button button--soft"
            onClick={filtersActive ? clearFilters : onAdd}
          >
            {filtersActive ? "清除筛选" : "记下第一笔"}
          </button>
        </div>
      )}
    </div>
  );
}
