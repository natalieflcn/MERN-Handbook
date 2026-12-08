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
