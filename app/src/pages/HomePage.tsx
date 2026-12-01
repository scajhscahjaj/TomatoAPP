import {
  categoryTotals,
  formatAmount,
  formatCurrency,
  monthLabel,
  todayKey,
} from "../lib/format";
import type { Category, Expense } from "../types";
import { ExpenseRow } from "../components/ExpenseRow";
import { Icon } from "../components/Icon";
import { MonthSwitcher } from "../components/MonthSwitcher";

interface HomePageProps {
  month: string;
  categories: Category[];
  expenses: Expense[];
  onMonthChange: (month: string) => void;
  onAdd: () => void;
  onEdit: (expense: Expense) => void;
  onDelete: (expense: Expense) => void;
  onShowRecords: () => void;
}

export function HomePage({
  month,
  categories,
  expenses,
  onMonthChange,
  onAdd,
  onEdit,
  onDelete,
  onShowRecords,
}: HomePageProps) {
  const total = expenses.reduce((sum, expense) => sum + expense.amountCents, 0);
  const today = todayKey();
  const todayTotal = expenses
    .filter((expense) => expense.occurredAt.startsWith(today))
    .reduce((sum, expense) => sum + expense.amountCents, 0);
  const categoryMap = categoryTotals(expenses);
  const topEntry = [...categoryMap.entries()][0];
  const topCategory = topEntry
    ? categories.find((category) => category.id === topEntry[0])
    : undefined;

  return (
    <div className="page home-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">你的本地账本</p>
          <h1>今天，也把钱花明白。</h1>
        </div>
        <button type="button" className="button button--primary" onClick={onAdd}>
          <Icon name="plus" size={18} />
          记一笔
        </button>
      </div>

      <MonthSwitcher month={month} onChange={onMonthChange} />

      <section className="hero-card">
        <div className="hero-copy">
          <p>{monthLabel(month)}支出</p>
          <div className="hero-amount">
            <span>¥</span>
            {formatAmount(total)}
          </div>
          <p className="hero-caption">
            共 {expenses.length} 笔
            {topCategory ? `，花得最多的是${topCategory.name}` : "，从今天开始留下记录"}
          </p>
          <button type="button" className="hero-action" onClick={onAdd}>
            继续记录
            <Icon name="chevron-right" size={16} />
          </button>
        </div>
        <div className="hero-orbit" aria-hidden="true">
          <div className="hero-orbit-ring" />
          <div className="hero-horse">
            <img src="/logo.svg" alt="" />
          </div>
          <span className="orbit-dot orbit-dot--one" />
          <span className="orbit-dot orbit-dot--two" />
        </div>
      </section>

      <div className="metric-grid">
        <article className="metric-card">
          <span className="metric-icon metric-icon--orange">
            <Icon name="calendar" size={19} />
          </span>
          <div>
            <p>今日支出</p>
            <strong>{formatCurrency(todayTotal)}</strong>
          </div>
        </article>
        <article className="metric-card">
          <span className="metric-icon metric-icon--blue">
            <Icon name="receipt" size={19} />
          </span>
          <div>
            <p>本月笔数</p>
            <strong>{expenses.length} 笔</strong>
          </div>
        </article>
        <article className="metric-card">
          <span className="metric-icon metric-icon--green">
            <Icon name="chart" size={19} />
          </span>
          <div>
            <p>平均每笔</p>
            <strong>
              {formatCurrency(expenses.length ? Math.round(total / expenses.length) : 0)}
            </strong>
          </div>
        </article>
      </div>

      <div className="content-columns">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">最近记录</p>
              <h2>每一笔，都有迹可循</h2>
            </div>
            {expenses.length > 0 && (
              <button type="button" className="text-button" onClick={onShowRecords}>
                查看全部
                <Icon name="chevron-right" size={15} />
              </button>
            )}
          </div>
          {expenses.length ? (
            <div className="expense-list">
              {expenses.slice(0, 5).map((expense) => (
                <ExpenseRow
                  key={expense.id}
                  expense={expense}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  compact
                />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <span className="empty-icon">
                <Icon name="receipt" size={28} />
              </span>
              <h3>这个月还没有记录</h3>
              <p>先记下第一笔，月底就能看清钱花在了哪里。</p>
              <button type="button" className="button button--soft" onClick={onAdd}>
                记下第一笔
              </button>
            </div>
          )}
        </section>

        <section className="panel category-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">分类速览</p>
              <h2>钱都花在哪</h2>
            </div>
          </div>
          {categoryMap.size ? (
            <div className="mini-category-list">
              {[...categoryMap.entries()].slice(0, 5).map(([categoryId, amount]) => {
                const category = categories.find((item) => item.id === categoryId);
                const percent = total ? Math.max(4, Math.round((amount / total) * 100)) : 0;
                return (
                  <div className="mini-category" key={categoryId}>
                    <div className="mini-category-top">
                      <span className={`category-dot color-${categoryId}`} />
                      <strong>{category?.name ?? "其他"}</strong>
                      <span>{formatCurrency(amount)}</span>
                    </div>
                    <div className="progress-track">
                      <div
                        className={`progress-fill color-bg-${categoryId}`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="quiet-empty">
              <Icon name="chart" size={26} />
              <p>有支出后，这里会自动生成分类占比。</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
