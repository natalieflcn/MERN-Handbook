import { describe, expect, it } from "vitest";
import type { Grade } from "../study/leitner/leitner";
import type { TestSessionRecord } from "./data/testHistory";
import { getAttemptPage, getAttempts, getTrackRecord, latestScore } from "./trackRecord";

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

describe("getAttempts", () => {
  it("is empty for a set that has never been tested", () => {
    expect(getAttempts(history, "closures")).toEqual([]);
  });

  it("lists the set's attempts newest first, each compared with the one before", () => {
    const attempts = getAttempts(history, "scope");
    expect(
      attempts.map(({ id, endedAt, score, change, expired, total, clockMs }) => ({
        id,
        endedAt,
        score,
        change,
        expired,
        total,
        clockMs,
      })),
    ).toEqual([
      { id: "scope-3000", endedAt: 3_000, score: 100, change: 30, expired: 0, total: 2, clockMs: 10_000 },
      { id: "scope-2000", endedAt: 2_000, score: 70, change: 50, expired: 0, total: 2, clockMs: 18_000 },
      { id: "scope-1000", endedAt: 1_000, score: 20, change: null, expired: 1, total: 2, clockMs: 40_000 },
    ]);
    expect(attempts[2].responses).toBe(history[3].responses);
  });
});

describe("getAttemptPage", () => {
  // Pages of 2, so the three "scope" attempts make two pages.
  const ids = (page: number) =>
    getAttemptPage(history, "scope", page, 2).attempts.map((a) => a.id);

  it("slices the attempts into pages, keeping changes across the page break", () => {
    expect(getAttemptPage(history, "scope", 1, 2)).toMatchObject({
      total: 3,
      page: 1,
      pageCount: 2,
      pageSize: 2,
    });
    expect(ids(1)).toEqual(["scope-3000", "scope-2000"]);
    expect(ids(2)).toEqual(["scope-1000"]);
    // The second row compares with the first row of page 2.
    expect(getAttemptPage(history, "scope", 1, 2).attempts[1].change).toBe(50);
  });

  it("clamps a page out of range to the nearest real page", () => {
    expect(getAttemptPage(history, "scope", 9, 2).page).toBe(2);
    expect(getAttemptPage(history, "scope", 0, 2).page).toBe(1);
    expect(getAttemptPage(history, "scope", NaN, 2).page).toBe(1);
  });

  it("has one empty page for a set that has never been tested", () => {
    expect(getAttemptPage(history, "closures", 1)).toMatchObject({
      attempts: [],
      total: 0,
      page: 1,
      pageCount: 1,
    });
  });
});
