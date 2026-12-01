import { useEffect, useMemo, useState, type FormEvent } from "react";
import { api } from "../lib/api";
import type { Category } from "../types";
import { Icon } from "./Icon";
import { Modal } from "./Modal";

type Notify = (message: string, tone?: "success" | "error") => void;

interface CategoryManagerProps {
  categories: Category[];
  onChanged: () => Promise<void>;
  onClose: () => void;
  notify: Notify;
}

type CreateMode = "primary" | "secondary";

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function CategoryManager({
  categories,
  onChanged,
  onClose,
  notify,
}: CategoryManagerProps) {
  const primaryCategories = useMemo(
    () => categories.filter((category) => !category.parentId),
    [categories],
  );
  const [createMode, setCreateMode] = useState<CreateMode>("primary");
  const [primaryName, setPrimaryName] = useState("");
  const [firstChildName, setFirstChildName] = useState("");
  const [secondaryParentId, setSecondaryParentId] = useState(
    primaryCategories[0]?.id ?? "",
  );
  const [secondaryName, setSecondaryName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const parentStillExists = primaryCategories.some(
      (category) => category.id === secondaryParentId,
    );
    if (!parentStillExists) {
      setSecondaryParentId(primaryCategories[0]?.id ?? "");
    }
  }, [primaryCategories, secondaryParentId]);

  async function createCategory(event: FormEvent) {
    event.preventDefault();
    setError("");
    setBusy("create");
    try {
      await api.createCategory({
        name: createMode === "primary" ? primaryName : secondaryName,
        parentId:
          createMode === "secondary" ? secondaryParentId || null : null,
        childName:
          createMode === "primary" ? firstChildName.trim() || null : null,
      });
      await onChanged();
      if (createMode === "primary") {
        setPrimaryName("");
        setFirstChildName("");
        notify("一级分类和第一个二级分类已创建");
      } else {
        setSecondaryName("");
        notify("二级分类已创建");
      }
    } catch (createError) {
      setError(errorText(createError));
    } finally {
      setBusy("");
    }
  }

  function beginRename(category: Category) {
    setError("");
    setEditingId(category.id);
    setEditingName(category.name);
  }

  async function renameCategory(event: FormEvent) {
    event.preventDefault();
    if (!editingId) {
      return;
    }
    setError("");
    setBusy(`rename-${editingId}`);
    try {
      await api.renameCategory(editingId, editingName);
      await onChanged();
      setEditingId(null);
      setEditingName("");
      notify("分类名称已修改");
    } catch (renameError) {
      setError(errorText(renameError));
    } finally {
      setBusy("");
    }
  }

  async function deleteCategory(category: Category) {
    const childCount = categories.filter(
      (item) => item.parentId === category.id,
    ).length;
    const childMessage =
      childCount > 0 ? `，以及它下面 ${childCount} 个二级分类` : "";
    const confirmed = window.confirm(
      `确定删除自定义分类「${category.name}」${childMessage}吗？\n\n如果分类正在被账目使用，系统会拒绝删除。`,
    );
    if (!confirmed) {
      return;
    }
    setError("");
    setBusy(`delete-${category.id}`);
    try {
      await api.deleteCategory(category.id);
      await onChanged();
      if (editingId === category.id) {
        setEditingId(null);
      }
      notify("分类已删除");
    } catch (deleteError) {
      setError(errorText(deleteError));
    } finally {
      setBusy("");
    }
  }

  return (
    <Modal
      title="管理分类"
      eyebrow="自定义你的分类"
      onClose={onClose}
    >
      <div className="category-manager">
        <p className="category-manager-intro">
          预置分类受到保护，不能修改或删除。你可以管理自己创建的一级和二级分类。
        </p>

        <div className="category-mode-switch" role="tablist" aria-label="新增分类类型">
          <button
            type="button"
            role="tab"
            aria-selected={createMode === "primary"}
            className={createMode === "primary" ? "is-active" : ""}
            onClick={() => {
              setCreateMode("primary");
              setError("");
            }}
          >
            新增一级大类
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={createMode === "secondary"}
            className={createMode === "secondary" ? "is-active" : ""}
            onClick={() => {
              setCreateMode("secondary");
              setError("");
            }}
          >
            新增二级小类
          </button>
        </div>

        <form className="category-create-form" onSubmit={createCategory}>
          {createMode === "primary" ? (
            <div className="form-grid">
              <label className="field">
                <span>一级大类名称</span>
                <input
                  value={primaryName}
                  onChange={(event) => setPrimaryName(event.target.value)}
                  maxLength={20}
                  placeholder="例如：运动"
                />
              </label>
              <label className="field">
                <span>第一个二级小类</span>
                <input
                  value={firstChildName}
                  onChange={(event) => setFirstChildName(event.target.value)}
                  maxLength={20}
                  placeholder="例如：球类"
                />
              </label>
            </div>
          ) : (
            <div className="form-grid">
              <label className="field">
                <span>所属一级大类</span>
                <div className="select-wrap">
                  <select
                    value={secondaryParentId}
                    onChange={(event) =>
                      setSecondaryParentId(event.target.value)
                    }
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
                <span>二级小类名称</span>
                <input
                  value={secondaryName}
                  onChange={(event) => setSecondaryName(event.target.value)}
                  maxLength={20}
                  placeholder="例如：羽毛球"
                />
              </label>
            </div>
          )}

          <div className="category-create-actions">
            <span>名称会自动去除首尾空格，同一上级下不能重名。</span>
            <button
              type="submit"
              className="button button--primary"
              disabled={Boolean(busy)}
            >
              <Icon name="plus" size={17} />
              {busy === "create" ? "正在创建…" : "创建分类"}
            </button>
          </div>
        </form>

        {error && <p className="form-error">{error}</p>}

        <div className="category-manager-list" role="list">
          {primaryCategories.map((primary) => {
            const children = categories.filter(
              (category) => category.parentId === primary.id,
            );
            return (
              <section className="category-manager-group" key={primary.id}>
                <div className="category-manager-row" role="listitem">
                  <span className="category-manager-icon">
                    <Icon name={primary.icon} size={18} />
                  </span>
                  {editingId === primary.id ? (
                    <form
                      className="category-inline-edit"
                      onSubmit={renameCategory}
                    >
                      <input
                        autoFocus
                        value={editingName}
                        onChange={(event) => setEditingName(event.target.value)}
                        maxLength={20}
                        aria-label="修改一级分类名称"
                      />
                      <button
                        type="submit"
                        className="button button--primary"
                        disabled={Boolean(busy)}
                      >
                        保存
                      </button>
                      <button
                        type="button"
                        className="button button--ghost"
                        onClick={() => setEditingId(null)}
                      >
                        取消
                      </button>
                    </form>
                  ) : (
                    <>
                      <div className="category-manager-name">
                        <strong>{primary.name}</strong>
                        <span
                          className={
                            primary.isSystem
                              ? "category-badge category-badge--system"
                              : "category-badge category-badge--custom"
                          }
                        >
                          {primary.isSystem ? "预置" : "自定义"}
                        </span>
                      </div>
                      {!primary.isSystem && (
                        <div className="category-row-actions">
                          <button
                            type="button"
                            className="category-action"
                            onClick={() => beginRename(primary)}
                            aria-label={`修改${primary.name}名称`}
                          >
                            <Icon name="edit" size={15} />
                            改名
                          </button>
                          <button
                            type="button"
                            className="category-action category-action--danger"
                            onClick={() => void deleteCategory(primary)}
                            disabled={Boolean(busy)}
                            aria-label={`删除${primary.name}`}
                          >
                            <Icon name="trash" size={15} />
                            删除
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>

                <div className="category-manager-children" role="list">
                  {children.map((child) => (
                    <div className="category-manager-row" role="listitem" key={child.id}>
                      <span className="category-child-line" />
                      <span className="category-manager-icon category-manager-icon--child">
                        <Icon name={child.icon} size={15} />
                      </span>
                      {editingId === child.id ? (
                        <form
                          className="category-inline-edit"
                          onSubmit={renameCategory}
                        >
                          <input
                            autoFocus
                            value={editingName}
                            onChange={(event) =>
                              setEditingName(event.target.value)
                            }
                            maxLength={20}
                            aria-label="修改二级分类名称"
                          />
                          <button
                            type="submit"
                            className="button button--primary"
                            disabled={Boolean(busy)}
                          >
                            保存
                          </button>
                          <button
                            type="button"
                            className="button button--ghost"
                            onClick={() => setEditingId(null)}
                          >
                            取消
                          </button>
                        </form>
                      ) : (
                        <>
                          <div className="category-manager-name">
                            <strong>{child.name}</strong>
                            <span
                              className={
                                child.isSystem
                                  ? "category-badge category-badge--system"
                                  : "category-badge category-badge--custom"
                              }
                            >
                              {child.isSystem ? "预置" : "自定义"}
                            </span>
                          </div>
                          {!child.isSystem && (
                            <div className="category-row-actions">
                              <button
                                type="button"
                                className="category-action"
                                onClick={() => beginRename(child)}
                                aria-label={`修改${child.name}名称`}
                              >
                                <Icon name="edit" size={15} />
                                改名
                              </button>
                              <button
                                type="button"
                                className="category-action category-action--danger"
                                onClick={() => void deleteCategory(child)}
                                disabled={Boolean(busy)}
                                aria-label={`删除${child.name}`}
                              >
                                <Icon name="trash" size={15} />
                                删除
                              </button>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </Modal>
  );
}
