import { invoke } from "@tauri-apps/api/core";
import { open, save } from "@tauri-apps/plugin-dialog";
import type {
  Category,
  CategoryCreateInput,
  DataInfo,
  Expense,
  ExpenseInput,
} from "../types";

async function selectedPath(result: string | string[] | null): Promise<string | null> {
  if (Array.isArray(result)) {
    return result[0] ?? null;
  }
  return result;
}

export const api = {
  getCategories(): Promise<Category[]> {
    return invoke("get_categories");
  },

  createCategory(input: CategoryCreateInput): Promise<Category> {
    return invoke("create_category", { input });
  },

  renameCategory(id: string, name: string): Promise<Category> {
    return invoke("rename_category", { id, name });
  },

  deleteCategory(id: string): Promise<void> {
    return invoke("delete_category", { id });
  },

  listExpenses(month?: string): Promise<Expense[]> {
    return invoke("list_expenses", { month: month ?? null });
  },

  createExpense(input: ExpenseInput): Promise<Expense> {
    return invoke("create_expense", { input });
  },

  updateExpense(id: string, input: ExpenseInput): Promise<Expense> {
    return invoke("update_expense", { id, input });
  },

  deleteExpense(id: string): Promise<void> {
    return invoke("delete_expense", { id });
  },

  getDataInfo(): Promise<DataInfo> {
    return invoke("get_data_info");
  },

  async exportCsv(month?: string): Promise<string | null> {
    const path = await selectedPath(
      await save({
        title: "导出支出明细",
        defaultPath: month ? `番茄记账-${month}.csv` : "番茄记账-全部账目.csv",
        filters: [{ name: "CSV 表格", extensions: ["csv"] }],
      }),
    );
    if (!path) {
      return null;
    }
    return invoke("export_csv", { path, month: month ?? null });
  },

  async exportBackup(): Promise<string | null> {
    const date = new Date().toISOString().slice(0, 10);
    const path = await selectedPath(
      await save({
        title: "导出完整账本备份",
        defaultPath: `番茄记账-完整备份-${date}.json`,
        filters: [{ name: "番茄记账备份", extensions: ["json"] }],
      }),
    );
    if (!path) {
      return null;
    }
    return invoke("export_backup", { path });
  },

  async importBackup(): Promise<boolean> {
    const path = await selectedPath(
      await open({
        title: "选择番茄记账备份",
        multiple: false,
        directory: false,
        filters: [{ name: "番茄记账备份", extensions: ["json"] }],
      }),
    );
    if (!path) {
      return false;
    }
    await invoke("import_backup", { path });
    return true;
  },
};
