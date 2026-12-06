import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, renderHook } from "@testing-library/react";
import { useGradeShortcuts } from "./useGradeShortcuts";

const press = (key: string, init: KeyboardEventInit = {}) =>
  fireEvent.keyDown(window, { key, ...init });

describe("useGradeShortcuts", () => {
  it("grades with keys 1–4 when enabled", () => {
    const onGrade = vi.fn();
    renderHook(() => useGradeShortcuts(true, onGrade));
    press("1");
    press("4");
    expect(onGrade.mock.calls).toEqual([[1], [4]]);
  });

  it("does nothing while disabled (answer not seen yet)", () => {
    const onGrade = vi.fn();
    renderHook(() => useGradeShortcuts(false, onGrade));
    press("2");
    expect(onGrade).not.toHaveBeenCalled();
  });

  it("starts working once enabled", () => {
    const onGrade = vi.fn();
    const { rerender } = renderHook(
      ({ enabled }) => useGradeShortcuts(enabled, onGrade),
      { initialProps: { enabled: false } },
    );
    press("3");
    rerender({ enabled: true });
    press("3");
    expect(onGrade).toHaveBeenCalledTimes(1);
  });

  it.each(["0", "5", "a", "Enter", " "])("ignores the %j key", (key) => {
    const onGrade = vi.fn();
    renderHook(() => useGradeShortcuts(true, onGrade));
    press(key);
    expect(onGrade).not.toHaveBeenCalled();
  });

  it("ignores held-down keys and modifier shortcuts (e.g. Cmd+1 tab switching)", () => {
    const onGrade = vi.fn();
    renderHook(() => useGradeShortcuts(true, onGrade));
    press("1", { repeat: true });
    press("1", { metaKey: true });
    press("1", { ctrlKey: true });
    press("1", { altKey: true });
    expect(onGrade).not.toHaveBeenCalled();
  });

  it("ignores typing in a text field", () => {
    const onGrade = vi.fn();
    function WithInput() {
      useGradeShortcuts(true, onGrade);
      return <input aria-label="notes" />;
    }
    const { getByLabelText } = render(<WithInput />);
    fireEvent.keyDown(getByLabelText("notes"), { key: "2" });
    expect(onGrade).not.toHaveBeenCalled();
  });

  it("stops listening after unmount", () => {
    const onGrade = vi.fn();
    const { unmount } = renderHook(() => useGradeShortcuts(true, onGrade));
    unmount();
    press("1");
    expect(onGrade).not.toHaveBeenCalled();
  });
});
