import type { Category, Expense } from "../types";

const currencyFormatter = new Intl.NumberFormat("zh-CN", {
  style: "currency",
  currency: "CNY",
  minimumFractionDigits: 2,
});

const numberFormatter = new Intl.NumberFormat("zh-CN", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatCurrency(cents: number): string {
  return currencyFormatter.format(cents / 100);
}

export function formatAmount(cents: number): string {
  return numberFormatter.format(cents / 100);
}

export function currentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export function localDateTime(date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function shiftMonth(month: string, offset: number): string {
  const [year, monthNumber] = month.split("-").map(Number);
  const date = new Date(year, monthNumber - 1 + offset, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function monthLabel(month: string): string {
  const [year, monthNumber] = month.split("-");
  return `${year} 年 ${Number(monthNumber)} 月`;
}

export function shortMonthLabel(month: string): string {
  const [year, monthNumber] = month.split("-");
  return `${year}年${Number(monthNumber)}月`;
}

export function formatDate(dateTime: string): string {
  const date = new Date(dateTime);
  if (Number.isNaN(date.getTime())) {
    return dateTime.slice(0, 10);
  }
  return new Intl.DateTimeFormat("zh-CN", {
    month: "long",
    day: "numeric",
    weekday: "short",
  }).format(date);
}

export function formatTime(dateTime: string): string {
  const time = dateTime.split("T")[1] ?? "";
  return time.slice(0, 5);
}

export function dateKey(dateTime: string): string {
  return dateTime.slice(0, 10);
}

export function groupByDate(expenses: Expense[]): Map<string, Expense[]> {
  const groups = new Map<string, Expense[]>();
  for (const expense of expenses) {
    const key = dateKey(expense.occurredAt);
    const group = groups.get(key) ?? [];
    group.push(expense);
    groups.set(key, group);
  }
  return groups;
}

export function categoryTotals(expenses: Expense[]): Map<string, number> {
  const totals = new Map<string, number>();
  for (const expense of expenses) {
    totals.set(
      expense.primaryCategoryId,
      (totals.get(expense.primaryCategoryId) ?? 0) + expense.amountCents,
    );
  }
  return new Map(
    [...totals.entries()].sort((left, right) => right[1] - left[1]),
  );
}

export function secondaryTotals(
  expenses: Expense[],
  primaryCategoryId: string,
): Map<string, number> {
  const totals = new Map<string, number>();
  for (const expense of expenses) {
    if (expense.primaryCategoryId !== primaryCategoryId) {
      continue;
    }
    totals.set(
      expense.secondaryCategoryId,
      (totals.get(expense.secondaryCategoryId) ?? 0) + expense.amountCents,
    );
  }
  return new Map([...totals.entries()].sort((a, b) => b[1] - a[1]));
}

export function transactionId(categories: Category[], id: string): Category | undefined {
  return categories.find((category) => category.id === id);
}

export function todayKey(): string {
  return localDateTime().slice(0, 10);
}
