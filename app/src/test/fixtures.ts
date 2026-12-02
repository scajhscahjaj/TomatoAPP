import type { Category, Expense } from "../types";

export const food: Category = {
  id: "food",
  parentId: null,
  name: "餐饮",
  icon: "utensils",
  sortOrder: 10,
  isSystem: true,
};

export const breakfast: Category = {
  id: "food.breakfast",
  parentId: "food",
  name: "早餐",
  icon: "utensils",
  sortOrder: 11,
  isSystem: true,
};

export const lunch: Category = {
  id: "food.lunch",
  parentId: "food",
  name: "午餐",
  icon: "utensils",
  sortOrder: 12,
  isSystem: true,
};

export const transport: Category = {
  id: "transport",
  parentId: null,
  name: "交通",
  icon: "car",
  sortOrder: 20,
  isSystem: true,
};

export const taxi: Category = {
  id: "transport.taxi",
  parentId: "transport",
  name: "打车",
  icon: "car",
  sortOrder: 22,
  isSystem: true,
};

export const categories = [food, breakfast, lunch, transport, taxi];

export function makeExpense(overrides: Partial<Expense> = {}): Expense {
  return {
    id: "expense-1",
    amountCents: 1_250,
    currencyCode: "CNY",
    occurredAt: "2026-12-01T12:30",
    primaryCategoryId: "food",
    secondaryCategoryId: "food.lunch",
    primaryCategoryName: "餐饮",
    secondaryCategoryName: "午餐",
    primaryIcon: "utensils",
    secondaryIcon: "utensils",
    note: "面馆",
    createdAt: "2026-12-01T04:31:00Z",
    updatedAt: "2026-12-01T04:31:00Z",
    ...overrides,
  };
}
