import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useQuestionTimer } from "./useQuestionTimer";

// Fake timers replace setTimeout, setInterval and Date.now with a clock the
// test moves forward by hand, so a 30-second countdown runs instantly.
beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

function renderTimer(running = true, onExpire = vi.fn()) {
  const hook = renderHook(
    ({ running, onExpire }) => useQuestionTimer(30_000, running, onExpire),
    { initialProps: { running, onExpire } },
  );
  return { ...hook, onExpire };
}

const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));

describe("useQuestionTimer", () => {
  it("counts down and calls onExpire exactly once, at the deadline", () => {
    const { result, onExpire } = renderTimer();
    expect(result.current).toBe(30_000);

    advance(10_000);
    expect(result.current).toBe(20_000);
    expect(onExpire).not.toHaveBeenCalled();

    advance(20_000);
    expect(result.current).toBe(0);
    expect(onExpire).toHaveBeenCalledTimes(1);

    // Nothing fires again afterwards.
    advance(60_000);
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it("stops for good when paused: the time freezes and never expires", () => {
    const { result, rerender, onExpire } = renderTimer();
    advance(12_000);
    rerender({ running: false, onExpire });

    advance(60_000);
    expect(result.current).toBe(18_000);
    expect(onExpire).not.toHaveBeenCalled();
  });

  it("clears its timers on unmount, so nothing fires after leaving", () => {
    const { unmount, onExpire } = renderTimer();
    unmount();
    advance(60_000);
    expect(onExpire).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("calls the latest onExpire, without restarting the countdown", () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = renderTimer(true, first);

    advance(20_000);
    rerender({ running: true, onExpire: second });
    advance(10_000);

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });
});
