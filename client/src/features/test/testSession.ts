import type { Grade, RandomFn } from "../study/leitner/leitner";

// Test Mode rules, as plain functions with no React. A test is every card in
// a set, shuffled, each shown exactly once. The student grades each one 1–4;
// if a question's timer runs out first, it expires: it's graded 1 and earns
// no score. Unlike a study session, nothing comes back and nothing is skipped.

// Timer choices on the setup page. A custom duration must be a whole number
// of seconds in this range.
export const TIMER_PRESETS = [30, 60, 90] as const;
export const DEFAULT_TIMER_SECONDS = 30;
export const MIN_TIMER_SECONDS = 10;
export const MAX_TIMER_SECONDS = 300;

export interface TestResponse {
  cardId: string;
  grade: Grade;
  // True when the timer ran out before the answer was revealed (graded 1).
  expired: boolean;
  // Time on the clock: how long the question's timer ran before the answer
  // was revealed, or the full timer if it expired. Reading the answer and
  // choosing a grade aren't counted, since the timer is paused by then.
  clockMs: number;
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

// Records the student's grade for question `index` and moves to the next
// one. `clockMs` is how long its timer ran before the reveal.
export function recordResponse(
  state: TestState,
  index: number,
  grade: Grade,
  clockMs: number,
): TestState {
  return addResponse(state, index, { grade, expired: false, clockMs });
}

// The timer ran out on question `index`: graded 1 and marked expired.
// `clockMs` is the full timer.
export function expire(
  state: TestState,
  index: number,
  clockMs: number,
): TestState {
  return addResponse(state, index, { grade: 1, expired: true, clockMs });
}

// `index` must be the current question; anything else is a late or repeated
// call (say, a timer firing just as the student graded), so it's ignored and
// the same state comes back. That makes a double advance impossible.
function addResponse(
  state: TestState,
  index: number,
  response: Omit<TestResponse, "cardId">,
): TestState {
  if (isTestFinished(state) || index !== currentIndex(state)) return state;
  return {
    ...state,
    responses: [
      ...state.responses,
      { ...response, cardId: state.order[index] },
    ],
  };
}

// What each answer is worth toward a test's score. An expired question
// earns nothing: no answer was given in time. Grading yourself 1 still earns
// something, for having tried and then looked at the answer.
export const GRADE_PERCENT: Record<Grade, number> = {
  1: 40,
  2: 60,
  3: 80,
  4: 100,
};
export const EXPIRED_PERCENT = 0;

export function responsePercent(r: Pick<TestResponse, "grade" | "expired">) {
  return r.expired ? EXPIRED_PERCENT : GRADE_PERCENT[r.grade];
}

// A test's score: the mean of its questions' percentages, rounded to a
// whole percent.
export function testScore(
  responses: readonly Pick<TestResponse, "grade" | "expired">[],
): number {
  const sum = responses.reduce((total, r) => total + responsePercent(r), 0);
  return Math.round(sum / responses.length);
}

// Total time on the clock across a test's questions.
export function totalClockMs(
  responses: readonly Pick<TestResponse, "clockMs">[],
) {
  return responses.reduce((total, r) => total + r.clockMs, 0);
}

export interface TestResults {
  total: number;
  // Whole percent, 0–100 (see testScore).
  score: number;
  // Mean grade, 1–4. NaN only for an empty test, which can't happen (every
  // set has at least one card).
  average: number;
  // How many questions got each grade.
  counts: Record<Grade, number>;
  // Responses graded 1–2 (including expired) and 3–4, in test order.
  needsWork: TestResponse[];
  strong: TestResponse[];
  expired: number;
  // Total time on the clock, and its mean per question.
  clockMs: number;
  averageClockMs: number;
}

export function getResults(state: TestState): TestResults {
  const { responses } = state;
  const counts: Record<Grade, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
  let sum = 0;
  for (const r of responses) {
    counts[r.grade]++;
    sum += r.grade;
  }
  const clockMs = totalClockMs(responses);
  return {
    total: responses.length,
    score: testScore(responses),
    average: sum / responses.length,
    counts,
    needsWork: responses.filter((r) => r.grade <= 2),
    strong: responses.filter((r) => r.grade >= 3),
    expired: responses.filter((r) => r.expired).length,
    clockMs,
    averageClockMs: clockMs / responses.length,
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
