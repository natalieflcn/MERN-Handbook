import type { TestSessionRecord } from "./data/testHistory";
import { testScore, totalClockMs } from "./testSession";

// A student's history with one set, for the Track Record panel on its test
// setup page. Plain functions, so the dashboard can reuse them later.

export interface TrackRecord {
  attempts: number;
  // Epoch milliseconds the latest attempt ended.
  lastTakenAt: number;
  // Scores are whole percents (see testScore).
  latest: number;
  average: number;
  best: number;
  lowest: number;
  // Time on the clock for a whole test: the quickest and slowest attempts.
  fastestMs: number;
  slowestMs: number;
}

// `history` is newest first (as getTestHistory returns it). Null when the
// set has never been tested.
export function getTrackRecord(
  history: readonly TestSessionRecord[],
  setId: string,
): TrackRecord | null {
  const attempts = history.filter((t) => t.setId === setId);
  if (attempts.length === 0) return null;

  const scores = attempts.map((t) => testScore(t.responses));
  const times = attempts.map((t) => totalClockMs(t.responses));
  return {
    attempts: attempts.length,
    lastTakenAt: attempts[0].endedAt,
    latest: scores[0],
    average: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length),
    best: Math.max(...scores),
    lowest: Math.min(...scores),
    fastestMs: Math.min(...times),
    slowestMs: Math.max(...times),
  };
}

// The score of the set's most recent test, or null if it has none. Read
// before a new attempt is saved, it's the "last attempt" to compare with.
export function latestScore(
  history: readonly TestSessionRecord[],
  setId: string,
): number | null {
  const latest = history.find((t) => t.setId === setId);
  return latest ? testScore(latest.responses) : null;
}

// One finished attempt at a set, as a row of the test history table. Its
// questions aren't included: the results dialog fetches them when opened
// (fetchAttemptResponses), so a page of rows stays small.
export interface Attempt {
  id: string;
  // Epoch milliseconds the attempt ended.
  endedAt: number;
  score: number;
  // Points up or down from the attempt before it; null for the first.
  change: number | null;
  expired: number;
  total: number;
  // Time on the clock for the whole test.
  clockMs: number;
}

// Every attempt at a set, newest first like `history`. Each one's change is
// measured against the next entry, the attempt that came before it.
export function getAttempts(
  history: readonly TestSessionRecord[],
  setId: string,
): Attempt[] {
  const tests = history.filter((t) => t.setId === setId);
  const scores = tests.map((t) => testScore(t.responses));
  return tests.map((t, i) => ({
    id: t.id,
    endedAt: t.endedAt,
    score: scores[i],
    change: i + 1 < scores.length ? scores[i] - scores[i + 1] : null,
    expired: t.responses.filter((r) => r.expired).length,
    total: t.responses.length,
    clockMs: totalClockMs(t.responses),
  }));
}

// How many attempts one page of the test history table shows.
export const ATTEMPTS_PER_PAGE = 10;

// One page of a set's attempts, shaped like the response the API will send:
// the rows, plus what the table needs to label and page through them.
export interface AttemptPage {
  attempts: Attempt[];
  // Every attempt at the set, across all pages.
  total: number;
  // 1-based, and always a real page (see getAttemptPage).
  page: number;
  pageCount: number;
  pageSize: number;
}

// Page `page` of getAttempts. Changes are worked out over the whole history
// first, so the last row on a page still compares with the first row of the
// next. A page past the end shows the last page; anything below 1 (or not a
// number) shows the first. A set with no attempts has one empty page.
export function getAttemptPage(
  history: readonly TestSessionRecord[],
  setId: string,
  page: number,
  pageSize = ATTEMPTS_PER_PAGE,
): AttemptPage {
  const all = getAttempts(history, setId);
  const pageCount = Math.max(1, Math.ceil(all.length / pageSize));
  const current = Number.isInteger(page)
    ? Math.min(Math.max(page, 1), pageCount)
    : 1;
  const start = (current - 1) * pageSize;
  return {
    attempts: all.slice(start, start + pageSize),
    total: all.length,
    page: current,
    pageCount,
    pageSize,
  };
}
