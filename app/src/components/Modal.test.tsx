import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Modal } from "./Modal";

describe("Modal", () => {
  it("展示标题和窗口内容", () => {
    render(
      <Modal title="测试窗口" onClose={vi.fn()}>
        <p>窗口内容</p>
      </Modal>,
    );

    expect(screen.getByRole("dialog", { name: "测试窗口" })).toBeInTheDocument();
    expect(screen.getByText("窗口内容")).toBeInTheDocument();
  });

  it("展示可选的上方小标题", () => {
    render(
      <Modal title="测试窗口" eyebrow="分类管理" onClose={vi.fn()}>
        内容
      </Modal>,
    );

    expect(screen.getByText("分类管理")).toBeInTheDocument();
  });

  it("点击关闭按钮请求关闭", () => {
    const onClose = vi.fn();
    render(
      <Modal title="测试窗口" onClose={onClose}>
        内容
      </Modal>,
    );

    fireEvent.click(screen.getByRole("button", { name: "关闭" }));

    expect(onClose).toHaveBeenCalledOnce();
  });

  it("按 Escape 键请求关闭", () => {
    const onClose = vi.fn();
    render(
      <Modal title="测试窗口" onClose={onClose}>
        内容
      </Modal>,
    );

    fireEvent.keyDown(document, { key: "Escape" });

    expect(onClose).toHaveBeenCalledOnce();
  });

  it("点击窗口外部背景请求关闭", () => {
    const onClose = vi.fn();
    render(
      <Modal title="测试窗口" onClose={onClose}>
        内容
      </Modal>,
    );

    fireEvent.mouseDown(screen.getByRole("presentation"));

    expect(onClose).toHaveBeenCalledOnce();
  });

  it("点击窗口内部不会关闭", () => {
    const onClose = vi.fn();
    render(
      <Modal title="测试窗口" onClose={onClose}>
        内容
      </Modal>,
    );

    fireEvent.mouseDown(screen.getByRole("dialog"));

    expect(onClose).not.toHaveBeenCalled();
  });

  it("打开时锁定页面滚动，关闭后恢复", () => {
    const { unmount } = render(
      <Modal title="测试窗口" onClose={vi.fn()}>
        内容
      </Modal>,
    );

    expect(document.body).toHaveClass("modal-open");
    unmount();
    expect(document.body).not.toHaveClass("modal-open");
  });

  it("支持紧凑宽度样式", () => {
    const { container } = render(
      <Modal title="测试窗口" onClose={vi.fn()} width="compact">
        内容
      </Modal>,
    );

    expect(container.querySelector(".modal-card--compact")).toBeInTheDocument();
  });
});
