import { describe, expect, it } from "vitest";
import type { Grade } from "../study/leitner/leitner";
import type { TestSessionRecord } from "./data/testHistory";
import { getTrackRecord, latestScore } from "./trackRecord";

// A test at `setId` ending at `endedAt`, with one response per entry of
// `grades` (0 = expired), each taking `clockMs` on the clock.
function attempt(
  setId: string,
  endedAt: number,
  grades: (Grade | 0)[],
  clockMs: number,
): TestSessionRecord {
  return {
    id: `${setId}-${endedAt}`,
    subjectId: "js",
    setId,
    timerSeconds: 30,
    startedAt: endedAt - 60_000,
    endedAt,
    responses: grades.map((g, i) => ({
      cardId: `c${i}`,
      question: "Q",
      answer: "A",
      grade: g === 0 ? 1 : g,
      expired: g === 0,
      clockMs,
    })),
  };
}

// Newest first, like getTestHistory.
const history = [
  attempt("scope", 3_000, [4, 4], 5_000), // 100%, 10s on the clock
  attempt("other", 2_500, [1], 30_000),
  attempt("scope", 2_000, [3, 2], 9_000), // 70%, 18s
  attempt("scope", 1_000, [1, 0], 20_000), // 20%, 40s
];

describe("getTrackRecord", () => {
  it("is null for a set that has never been tested", () => {
    expect(getTrackRecord(history, "closures")).toBeNull();
  });

  it("summarizes only the set's attempts", () => {
    expect(getTrackRecord(history, "scope")).toEqual({
      attempts: 3,
      lastTakenAt: 3_000,
      latest: 100,
      average: 63, // (100 + 70 + 20) / 3 = 63.3
      best: 100,
      lowest: 20,
      fastestMs: 10_000,
      slowestMs: 40_000,
    });
  });
});

describe("latestScore", () => {
  it("is the newest attempt's score, or null with none", () => {
    expect(latestScore(history, "scope")).toBe(100);
    expect(latestScore(history, "other")).toBe(40);
    expect(latestScore(history, "closures")).toBeNull();
  });
});
