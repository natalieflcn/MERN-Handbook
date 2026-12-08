import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useStudySession } from "./useStudySession";
import type { Box, Grade } from "../leitner/leitner";
import type { Flashcard } from "../types";

// The Leitner rules themselves are tested in leitner.test.ts. These tests
// cover what the hook adds: keeping the session in state, looking up card
// content, starting boxes, timing, and reporting the finished session once.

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

function renderSession(
  startingBoxes: Partial<Record<string, Box>> = {},
  onFinish = vi.fn(),
  reactStrictMode = false,
) {
  const hook = renderHook(
    () => useStudySession(CARDS, startingBoxes, onFinish),
    { reactStrictMode },
  );
  return { ...hook, onFinish };
}

// Answers whatever card is showing with `grade` until the session ends.
function answerAll(result: { current: ReturnType<typeof useStudySession> }, grade: Grade) {
  let answers = 0;
  while (!result.current.finished) {
    act(() => result.current.answer(grade));
    answers++;
  }
  return answers;
}

describe("useStudySession", () => {
  it("starts with one of the set's cards showing, and nothing finished", () => {
    const { result } = renderSession();
    const { currentCard, currentProgress, finished, durationMs } = result.current;
    expect(CARDS).toContainEqual(currentCard);
    expect(currentProgress?.cardId).toBe(currentCard?.id);
    expect(currentProgress?.grades).toEqual([]);
    expect(finished).toBe(false);
    expect(durationMs).toBeNull();
    expect(result.current.progress).toMatchObject({ total: 3, remaining: 3, mastered: 0, retired: 0 });
  });

  it("starts cards in the boxes given, and the rest in Box 1", () => {
    const { result } = renderSession({ a: 3, b: 2 });
    const boxOf = (id: string) => result.current.session.cards.find((c) => c.cardId === id)?.box;
    expect(boxOf("a")).toBe(3);
    expect(boxOf("b")).toBe(2);
    expect(boxOf("c")).toBe(1);
  });

  it("records each answer on the card it was given to, then moves on", () => {
    const { result } = renderSession();
    const first = result.current.currentCard!.id;
    act(() => result.current.answer(2));
    const card = result.current.session.cards.find((c) => c.cardId === first)!;
    expect(card.grades).toEqual([2]);
    // Never the same card twice in a row while others remain.
    expect(result.current.currentCard!.id).not.toBe(first);
    expect(result.current.progress.answers).toBe(1);
  });

  it("removes a mastered card straight away", () => {
    const { result } = renderSession();
    const first = result.current.currentCard!.id;
    act(() => result.current.answer(4));
    expect(result.current.progress).toMatchObject({ remaining: 2, mastered: 1 });
    expect(result.current.session.cards.find((c) => c.cardId === first)!.status).toBe("mastered");
  });

  it("finishes when every card is mastered", () => {
    const { result } = renderSession();
    expect(answerAll(result, 4)).toBe(3);
    expect(result.current.finished).toBe(true);
    expect(result.current.currentCard).toBeNull();
    expect(result.current.currentProgress).toBeNull();
    expect(result.current.retiredCards).toEqual([]);
  });

  it("retires cards after three answers and lists them for review", () => {
    const { result } = renderSession();
    expect(answerAll(result, 1)).toBe(9);
    expect(result.current.progress).toMatchObject({ retired: 3, mastered: 0, remaining: 0 });
    expect([...result.current.retiredCards].sort((x, y) => x.id.localeCompare(y.id))).toEqual(CARDS);
  });

  it("reports the finished session once, with its start and end times", () => {
    const { result, onFinish } = renderSession();
    act(() => result.current.answer(4));
    vi.setSystemTime(START + 60_000);
    act(() => result.current.answer(4));
    expect(onFinish).not.toHaveBeenCalled();

    vi.setSystemTime(START + 90_000);
    act(() => result.current.answer(4));
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish).toHaveBeenCalledWith(START, START + 90_000);
    expect(result.current.durationMs).toBe(90_000);
  });

  it("reports it only once in Strict Mode, which renders twice", () => {
    const { result, onFinish } = renderSession({}, vi.fn(), true);
    answerAll(result, 4);
    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it("works without an onFinish (guests aren't recorded)", () => {
    const { result } = renderHook(() => useStudySession(CARDS));
    expect(() => answerAll(result, 4)).not.toThrow();
    expect(result.current.finished).toBe(true);
  });

  it("counts time spent on the first card before answering", () => {
    const { result } = renderSession();
    vi.setSystemTime(START + 5_000);
    act(() => result.current.answer(4));
    act(() => result.current.answer(4));
    act(() => result.current.answer(4));
    expect(result.current.durationMs).toBe(5_000);
  });
});
