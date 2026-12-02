import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MonthSwitcher } from "./MonthSwitcher";

describe("MonthSwitcher", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 2, 9, 5));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("显示当前账本月份", () => {
    render(<MonthSwitcher month="2026-01" onChange={vi.fn()} />);

    expect(
      screen.getByRole("button", { name: "2026 年 1 月" }),
    ).toBeInTheDocument();
  });

  it("请求切换到上个月", () => {
    const onChange = vi.fn();
    render(<MonthSwitcher month="2026-01" onChange={onChange} />);

    fireEvent.click(screen.getByRole("button", { name: "上个月" }));

    expect(onChange).toHaveBeenCalledWith("2025-12");
  });

  it("请求切换到下个月", () => {
    const onChange = vi.fn();
    render(<MonthSwitcher month="2026-12" onChange={onChange} />);

    fireEvent.click(screen.getByRole("button", { name: "下个月" }));

    expect(onChange).toHaveBeenCalledWith("2027-01");
  });

  it("点击月份标题回到本月", () => {
    const onChange = vi.fn();
    render(<MonthSwitcher month="2026-01" onChange={onChange} />);

    fireEvent.click(screen.getByRole("button", { name: "2026 年 1 月" }));

    expect(onChange).toHaveBeenCalledWith("2026-12");
  });
});
