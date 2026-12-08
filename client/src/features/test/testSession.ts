import type { Grade, RandomFn } from "../study/leitner/leitner";

// Test Mode rules, as plain functions with no React. A test is every card in
// a set, shuffled, each shown exactly once. The student grades each one 1–4;
// if a question's timer runs out first, it's graded 1 and marked as timed
// out. Unlike a study session, nothing comes back and nothing is skipped.

// Timer choices on the setup page. A custom duration must be a whole number
// of seconds in this range.
export const TIMER_PRESETS = [30, 60, 90] as const;
export const DEFAULT_TIMER_SECONDS = 30;
export const MIN_TIMER_SECONDS = 10;
export const MAX_TIMER_SECONDS = 300;

export interface TestResponse {
  cardId: string;
  grade: Grade;
  // True when the timer ran out before the student graded it (graded 1).
  timedOut: boolean;
}

export interface TestState {
  // Card ids in the order they'll be asked.
  order: string[];
  // One per question asked so far, in order; its length is the index of the
  // current question.
  responses: TestResponse[];
}

// A shuffled copy (Fisher–Yates): walk from the end, swapping each item with
// a random one at or before it. Every order is equally likely. `rng` is a
// parameter so tests can pass a seeded generator.
export function shuffle<T>(items: readonly T[], rng: RandomFn): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function startTest(cardIds: string[], rng: RandomFn): TestState {
  return { order: shuffle(cardIds, rng), responses: [] };
}

// Index of the question on screen; equals order.length once finished.
export function currentIndex(state: TestState): number {
  return state.responses.length;
}

export function currentCardId(state: TestState): string | null {
  return state.order[currentIndex(state)] ?? null;
}

export function isTestFinished(state: TestState): boolean {
  return state.responses.length >= state.order.length;
}

// Records the response to question `index` and moves to the next one.
// `index` must be the current question; anything else is a late or repeated
// call (say, a timer firing just as the student graded), so it's ignored and
// the same state comes back. That makes a double advance impossible.
export function recordResponse(
  state: TestState,
  index: number,
  grade: Grade,
  timedOut = false,
): TestState {
  if (isTestFinished(state) || index !== currentIndex(state)) return state;
  const response: TestResponse = {
    cardId: state.order[index],
    grade,
    timedOut,
  };
  return { ...state, responses: [...state.responses, response] };
}

// The timer ran out on question `index`: graded 1, marked as timed out.
export function timeOut(state: TestState, index: number): TestState {
  return recordResponse(state, index, 1, true);
}

export interface TestResults {
  total: number;
  // Mean grade, 1–4. NaN only for an empty test, which can't happen (every
  // set has at least one card).
  average: number;
  // How many questions got each grade.
  counts: Record<Grade, number>;
  // Responses graded 1–2 (including timed out) and 3–4, in test order.
  needsWork: TestResponse[];
  strong: TestResponse[];
  timedOut: number;
}

export function getResults(state: TestState): TestResults {
  const { responses } = state;
  const counts: Record<Grade, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
  let sum = 0;
  for (const r of responses) {
    counts[r.grade]++;
    sum += r.grade;
  }
  return {
    total: responses.length,
    average: sum / responses.length,
    counts,
    needsWork: responses.filter((r) => r.grade <= 2),
    strong: responses.filter((r) => r.grade >= 3),
    timedOut: responses.filter((r) => r.timedOut).length,
  };
}

// Parses the ?timer= search param. Missing or invalid values fall back to
// the default, so a hand-edited URL still starts a sensible test.
export function parseTimerSeconds(value: string | null): number {
  const n = Number(value);
  return isValidTimerSeconds(n) ? n : DEFAULT_TIMER_SECONDS;
}

export function isValidTimerSeconds(n: number): boolean {
  return (
    Number.isInteger(n) && n >= MIN_TIMER_SECONDS && n <= MAX_TIMER_SECONDS
  );
}
