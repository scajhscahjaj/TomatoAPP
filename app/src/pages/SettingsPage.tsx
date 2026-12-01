import { useEffect, useState } from "react";
import { getVersion } from "@tauri-apps/api/app";
import { CategoryManager } from "../components/CategoryManager";
import { api } from "../lib/api";
import type { Category, DataInfo } from "../types";
import { Icon } from "../components/Icon";

type Notify = (message: string, tone?: "success" | "error") => void;

interface SettingsPageProps {
  month: string;
  categories: Category[];
  onCategoriesChanged: () => Promise<void>;
  onDataChanged: () => void;
  notify: Notify;
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function SettingsPage({
  month,
  categories,
  onCategoriesChanged,
  onDataChanged,
  notify,
}: SettingsPageProps) {
  const [dataInfo, setDataInfo] = useState<DataInfo | null>(null);
  const [version, setVersion] = useState("0.1.1");
  const [busy, setBusy] = useState("");
  const [categoryManagerOpen, setCategoryManagerOpen] = useState(false);

  async function refreshInfo() {
    try {
      const [info, appVersion] = await Promise.all([
        api.getDataInfo(),
        getVersion(),
      ]);
      setDataInfo(info);
      setVersion(appVersion);
    } catch (error) {
      notify(`读取应用信息失败：${errorText(error)}`, "error");
    }
  }

  useEffect(() => {
    void refreshInfo();
  }, []);

  async function exportCsv() {
    setBusy("csv");
    try {
      const path = await api.exportCsv();
      if (path) {
        notify("CSV 已导出，可以用表格软件打开");
      }
    } catch (error) {
      notify(`导出 CSV 失败：${errorText(error)}`, "error");
    } finally {
      setBusy("");
    }
  }

  async function exportBackup() {
    setBusy("backup");
    try {
      const path = await api.exportBackup();
      if (path) {
        notify("完整备份已保存");
      }
    } catch (error) {
      notify(`导出备份失败：${errorText(error)}`, "error");
    } finally {
      setBusy("");
    }
  }

  async function importBackup() {
    const confirmed = window.confirm(
      "恢复备份会覆盖当前电脑里的全部支出记录。继续前，请确认你想使用备份中的数据。",
    );
    if (!confirmed) {
      return;
    }
    setBusy("restore");
    try {
      const restored = await api.importBackup();
      if (restored) {
        notify("账本已从备份恢复");
        await refreshInfo();
        onDataChanged();
      }
    } catch (error) {
      notify(`恢复备份失败：${errorText(error)}`, "error");
    } finally {
      setBusy("");
    }
  }

  async function categoriesChanged() {
    await onCategoriesChanged();
    await refreshInfo();
  }

  return (
    <div className="page settings-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">设置与数据</p>
          <h1>你的账本，由你掌控。</h1>
        </div>
      </div>

      <section className="privacy-banner">
        <span>
          <Icon name="shield" size={25} />
        </span>
        <div>
          <h2>本地优先，不上传账目</h2>
          <p>
            番茄记账不需要账号。你的支出默认只保存在这台电脑上；请定期导出完整备份。
          </p>
        </div>
      </section>

      <div className="settings-grid">
        <section className="panel settings-card">
          <div className="settings-card-heading">
            <span className="settings-icon">
              <Icon name="database" size={22} />
            </span>
            <div>
              <p className="eyebrow">本地数据</p>
              <h2>账本概况</h2>
            </div>
          </div>
          <div className="data-stats">
            <div>
              <strong>{dataInfo?.expenseCount ?? "—"}</strong>
              <span>笔支出</span>
            </div>
            <div>
              <strong>{dataInfo?.categoryCount ?? "—"}</strong>
              <span>个分类</span>
            </div>
          </div>
          <div className="path-box">
            <span>数据目录</span>
            <code>{dataInfo?.dataDir ?? "正在读取…"}</code>
          </div>
          <p className="settings-hint">
            数据文件保存在应用专用目录。移动或手动修改数据库文件可能导致账本损坏。
          </p>
        </section>

        <section className="panel settings-card">
          <div className="settings-card-heading">
            <span className="settings-icon settings-icon--warm">
              <Icon name="more" size={22} />
            </span>
            <div>
              <p className="eyebrow">分类管理</p>
              <h2>管理你的记账分类</h2>
            </div>
          </div>
          <p className="settings-description">
            预置分类不能修改或删除。你可以新增一级和二级分类，也可以修改或删除自己创建的分类。
          </p>
          <div className="settings-actions">
            <button
              type="button"
              className="button button--soft"
              onClick={() => setCategoryManagerOpen(true)}
            >
              <Icon name="settings" size={17} />
              打开分类管理
            </button>
          </div>
        </section>

        <section className="panel settings-card">
          <div className="settings-card-heading">
            <span className="settings-icon settings-icon--warm">
              <Icon name="download" size={22} />
            </span>
            <div>
              <p className="eyebrow">导出</p>
              <h2>留一份看得见的账</h2>
            </div>
          </div>
          <p className="settings-description">
            CSV 适合在 Excel 等表格软件中查看；完整备份用于换电脑或重装后恢复全部数据。
          </p>
          <div className="settings-actions">
            <button
              type="button"
              className="button button--soft"
              onClick={exportCsv}
              disabled={Boolean(busy)}
            >
              <Icon name="download" size={17} />
              {busy === "csv" ? "正在导出…" : `导出 ${month} CSV`}
            </button>
            <button
              type="button"
              className="button button--soft"
              onClick={exportBackup}
              disabled={Boolean(busy)}
            >
              <Icon name="download" size={17} />
              {busy === "backup" ? "正在备份…" : "导出完整备份"}
            </button>
          </div>
        </section>

        <section className="panel settings-card">
          <div className="settings-card-heading">
            <span className="settings-icon settings-icon--blue">
              <Icon name="upload" size={22} />
            </span>
            <div>
              <p className="eyebrow">恢复</p>
              <h2>从备份找回账本</h2>
            </div>
          </div>
          <p className="settings-description">
            仅选择由番茄记账导出的 JSON 完整备份。恢复会覆盖当前账本，操作前请仔细确认。
          </p>
          <button
            type="button"
            className="button button--danger-soft"
            onClick={importBackup}
            disabled={Boolean(busy)}
          >
            <Icon name="upload" size={17} />
            {busy === "restore" ? "正在恢复…" : "选择备份并恢复"}
          </button>
        </section>

        <section className="panel settings-card about-card">
          <div className="about-brand">
            <img src="/logo.svg" alt="" />
            <div>
              <h2>番茄记账</h2>
              <span>版本 {version}</span>
            </div>
          </div>
          <p>
            轻量、离线、人民币记账工具。两级分类、月度统计，数据留在本机。
          </p>
          <div className="about-note">
            <Icon name="info" size={17} />
            <span>支持自定义分类；首版暂不支持云同步</span>
          </div>
        </section>
      </div>

      {categoryManagerOpen && (
        <CategoryManager
          categories={categories}
          onChanged={categoriesChanged}
          onClose={() => setCategoryManagerOpen(false)}
          notify={notify}
        />
      )}
    </div>
  );
}
