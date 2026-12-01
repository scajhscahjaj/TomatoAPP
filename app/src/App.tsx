import { useCallback, useEffect, useRef, useState } from "react";
import "./App.css";
import { ExpenseForm } from "./components/ExpenseForm";
import { Icon, type IconName } from "./components/Icon";
import { api } from "./lib/api";
import { currentMonth } from "./lib/format";
import { HomePage } from "./pages/HomePage";
import { RecordsPage } from "./pages/RecordsPage";
import { SettingsPage } from "./pages/SettingsPage";
import { SnakeGamePage } from "./pages/SnakeGamePage";
import { StatsPage } from "./pages/StatsPage";
import type {
  Category,
  Expense,
  ExpenseInput,
  PageId,
} from "./types";

const navigation: { id: PageId; label: string; icon: IconName }[] = [
  { id: "home", label: "首页", icon: "home" },
  { id: "records", label: "明细", icon: "receipt" },
  { id: "stats", label: "统计", icon: "chart" },
  { id: "game", label: "小游戏", icon: "gamepad" },
  { id: "settings", label: "设置", icon: "settings" },
];

interface Toast {
  message: string;
  tone: "success" | "error";
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function App() {
  const [page, setPage] = useState<PageId>("home");
  const [month, setMonth] = useState(currentMonth());
  const [categories, setCategories] = useState<Category[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [expenseFormOpen, setExpenseFormOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const toastTimer = useRef<number | null>(null);

  const notify = useCallback(
    (message: string, tone: "success" | "error" = "success") => {
      setToast({ message, tone });
      if (toastTimer.current !== null) {
        window.clearTimeout(toastTimer.current);
      }
      toastTimer.current = window.setTimeout(() => setToast(null), 3600);
    },
    [],
  );

  const loadCategories = useCallback(async () => {
    try {
      setCategories(await api.getCategories());
    } catch (error) {
      notify(`无法读取分类：${errorText(error)}`, "error");
    }
  }, [notify]);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .listExpenses(month)
      .then((result) => {
        if (active) {
          setExpenses(result);
          setLoading(false);
        }
      })
      .catch((error) => {
        if (active) {
          notify(`无法读取账本：${errorText(error)}`, "error");
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [month, notify, refreshKey]);

  useEffect(
    () => () => {
      if (toastTimer.current !== null) {
        window.clearTimeout(toastTimer.current);
      }
    },
    [],
  );

  function openCreateForm() {
    setEditingExpense(null);
    setExpenseFormOpen(true);
  }

  function openEditForm(expense: Expense) {
    setEditingExpense(expense);
    setExpenseFormOpen(true);
  }

  async function saveExpense(input: ExpenseInput, id?: string) {
    if (id) {
      await api.updateExpense(id, input);
      notify("这笔支出已更新");
    } else {
      await api.createExpense(input);
      notify("记账成功");
    }
    setExpenseFormOpen(false);
    setEditingExpense(null);
    setRefreshKey((key) => key + 1);
  }

  async function deleteExpense(expense: Expense) {
    const confirmed = window.confirm(
      `确定删除这笔 ${expense.secondaryCategoryName} 支出吗？删除后会同时从统计中移除。`,
    );
    if (!confirmed) {
      return;
    }
    try {
      await api.deleteExpense(expense.id);
      notify("这笔支出已删除");
      setRefreshKey((key) => key + 1);
    } catch (error) {
      notify(`删除失败：${errorText(error)}`, "error");
    }
  }

  function dataChanged() {
    setRefreshKey((key) => key + 1);
    void loadCategories();
  }

  const todayText = new Intl.DateTimeFormat("zh-CN", {
    month: "long",
    day: "numeric",
    weekday: "long",
  }).format(new Date());

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <img src="/logo.svg" alt="" className="brand-mark" />
          <div>
            <strong>番茄记账</strong>
            <span>FANQIE</span>
          </div>
        </div>

        <nav className="primary-nav" aria-label="主导航">
          {navigation.map((item) => (
            <button
              key={item.id}
              type="button"
              className={page === item.id ? "is-active" : ""}
              onClick={() => setPage(item.id)}
            >
              <Icon name={item.icon} size={20} />
              <span>{item.label}</span>
              {page === item.id && <i />}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="local-badge">
            <span>
              <Icon name="shield" size={17} />
            </span>
            <div>
              <strong>本地账本</strong>
              <small>数据不上传云端</small>
            </div>
          </div>
          <p className="sidebar-date">{todayText}</p>
          <p className="sidebar-version">番茄记账 · 0.1.1</p>
        </div>
      </aside>

      <main className="main-content">
        {loading && expenses.length === 0 ? (
          <div className="loading-page">
            <img src="/logo.svg" alt="" />
            <span>正在翻开账本…</span>
          </div>
        ) : (
          <>
            {page === "home" && (
              <HomePage
                month={month}
                categories={categories}
                expenses={expenses}
                onMonthChange={setMonth}
                onAdd={openCreateForm}
                onEdit={openEditForm}
                onDelete={deleteExpense}
                onShowRecords={() => setPage("records")}
              />
            )}
            {page === "records" && (
              <RecordsPage
                month={month}
                categories={categories}
                expenses={expenses}
                onMonthChange={setMonth}
                onAdd={openCreateForm}
                onEdit={openEditForm}
                onDelete={deleteExpense}
              />
            )}
            {page === "stats" && (
              <StatsPage
                month={month}
                categories={categories}
                expenses={expenses}
                onMonthChange={setMonth}
                onAdd={openCreateForm}
              />
            )}
            {page === "game" && <SnakeGamePage />}
            {page === "settings" && (
              <SettingsPage
                month={month}
                categories={categories}
                onCategoriesChanged={loadCategories}
                onDataChanged={dataChanged}
                notify={notify}
              />
            )}
          </>
        )}
      </main>

      <button
        type="button"
        className="mobile-add-button"
        onClick={openCreateForm}
        aria-label="记一笔"
      >
        <Icon name="plus" size={24} />
      </button>
      <nav className="mobile-nav" aria-label="移动端导航">
        {navigation.map((item) => (
          <button
            key={item.id}
            type="button"
            className={page === item.id ? "is-active" : ""}
            onClick={() => setPage(item.id)}
          >
            <Icon name={item.icon} size={19} />
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      {expenseFormOpen && (
        <ExpenseForm
          categories={categories}
          expense={editingExpense}
          onClose={() => {
            setExpenseFormOpen(false);
            setEditingExpense(null);
          }}
          onSave={saveExpense}
        />
      )}

      {toast && (
        <div className={`toast toast--${toast.tone}`} role="status">
          <span>
            <Icon name={toast.tone === "success" ? "shield" : "info"} size={18} />
          </span>
          {toast.message}
        </div>
      )}
    </div>
  );
}

export default App;
