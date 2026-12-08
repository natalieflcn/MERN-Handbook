import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useTestSession } from "./useTestSession";
import type { Flashcard } from "../../study/types";

// The scoring and shuffling rules are tested in testSession.test.ts. These
// tests cover what the hook adds: keeping the test in state, looking up the
// current card, ignoring late calls, and reporting the finished test once.

const CARDS: Flashcard[] = ["a", "b", "c"].map((id) => ({
  id,
  question: `Question ${id}`,
  answer: `Answer ${id}`,
}));

// Only Date is faked, so the clock stands still until a test moves it.
const START = new Date(2026, 11, 8, 10).getTime();
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(START);
});
afterEach(() => {
  vi.useRealTimers();
});

function renderTest(onFinish = vi.fn(), reactStrictMode = false) {
  const hook = renderHook(() => useTestSession(CARDS, onFinish), { reactStrictMode });
  return { ...hook, onFinish };
}

describe("useTestSession", () => {
  it("starts on question 1 of every card, shuffled", () => {
    const { result } = renderTest();
    const { state, index, total, currentCard, finished, results } = result.current;
    expect([...state.order].sort()).toEqual(["a", "b", "c"]);
    expect(index).toBe(0);
    expect(total).toBe(3);
    expect(currentCard).toEqual(CARDS.find((c) => c.id === state.order[0]));
    expect(finished).toBe(false);
    expect(results).toBeNull();
  });

  it("looks up any card's content by id", () => {
    const { result } = renderTest();
    expect(result.current.cardsById.get("b")?.question).toBe("Question b");
  });

  it("records a grade for the current question and moves to the next", () => {
    const { result } = renderTest();
    const { order } = result.current.state;
    act(() => result.current.grade(0, 3, 4_000));
    expect(result.current.index).toBe(1);
    expect(result.current.currentCard?.id).toBe(order[1]);
    expect(result.current.state.responses).toEqual([
      { cardId: order[0], grade: 3, expired: false, clockMs: 4_000 },
    ]);
  });

  it("records an expired question as a 1, marked expired", () => {
    const { result } = renderTest();
    act(() => result.current.expire(0, 30_000));
    expect(result.current.state.responses[0]).toMatchObject({ grade: 1, expired: true, clockMs: 30_000 });
    expect(result.current.index).toBe(1);
  });

  it("ignores a late call for a question already answered", () => {
    const { result } = renderTest();
    act(() => result.current.grade(0, 4, 2_000));
    // The timer firing just after the grade, still for question 0.
    act(() => result.current.expire(0, 30_000));
    act(() => result.current.grade(0, 2, 2_000));
    expect(result.current.index).toBe(1);
    expect(result.current.state.responses).toHaveLength(1);
    expect(result.current.state.responses[0].grade).toBe(4);
  });

  it("finishes after the last question, with results", () => {
    const { result } = renderTest();
    act(() => result.current.grade(0, 4, 1_000));
    act(() => result.current.grade(1, 4, 1_000));
    act(() => result.current.expire(2, 30_000));
    expect(result.current.finished).toBe(true);
    expect(result.current.currentCard).toBeNull();
    expect(result.current.index).toBe(3);
    // (100 + 100 + 0) / 3, rounded.
    expect(result.current.results).toMatchObject({ total: 3, score: 67, expired: 1, clockMs: 32_000 });
  });

  it("reports the finished test once, with its final state and times", () => {
    const { result, onFinish } = renderTest();
    act(() => result.current.grade(0, 3, 1_000));
    act(() => result.current.grade(1, 3, 1_000));
    expect(onFinish).not.toHaveBeenCalled();

    vi.setSystemTime(START + 45_000);
    act(() => result.current.grade(2, 3, 1_000));
    expect(onFinish).toHaveBeenCalledTimes(1);
    const [state, startedAt, endedAt] = onFinish.mock.calls[0];
    expect(state.responses).toHaveLength(3);
    expect(startedAt).toBe(START);
    expect(endedAt).toBe(START + 45_000);

    // Calls after the end change nothing and don't report again.
    act(() => result.current.grade(2, 1, 1_000));
    act(() => result.current.expire(3, 30_000));
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(result.current.state.responses).toHaveLength(3);
  });

  it("reports it only once in Strict Mode, which renders twice", () => {
    const { result, onFinish } = renderTest(vi.fn(), true);
    act(() => result.current.grade(0, 4, 1_000));
    act(() => result.current.grade(1, 4, 1_000));
    act(() => result.current.grade(2, 4, 1_000));
    expect(onFinish).toHaveBeenCalledTimes(1);
  });
});
