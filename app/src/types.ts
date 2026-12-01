export type PageId = "home" | "records" | "stats" | "game" | "settings";

export interface Category {
  id: string;
  parentId: string | null;
  name: string;
  icon: string;
  sortOrder: number;
  isSystem: boolean;
}

export interface CategoryCreateInput {
  name: string;
  parentId: string | null;
  childName: string | null;
}

export interface Expense {
  id: string;
  amountCents: number;
  currencyCode: string;
  occurredAt: string;
  primaryCategoryId: string;
  secondaryCategoryId: string;
  primaryCategoryName: string;
  secondaryCategoryName: string;
  primaryIcon: string;
  secondaryIcon: string;
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExpenseInput {
  amountCents: number;
  occurredAt: string;
  primaryCategoryId: string;
  secondaryCategoryId: string;
  note: string;
}

export interface DataInfo {
  dataDir: string;
  databasePath: string;
  expenseCount: number;
  categoryCount: number;
}

export interface CategoryTotal {
  category: Category;
  amountCents: number;
  count: number;
}
