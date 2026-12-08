import { describe, expect, it } from "vitest";
import { seededRandom, fixedRandom } from "../../test/seededRandom";
import {
  currentCardId,
  currentIndex,
  expire,
  getResults,
  isTestFinished,
  isValidTimerSeconds,
  parseTimerSeconds,
  recordResponse,
  shuffle,
  startTest,
  testScore,
} from "./testSession";

const ids = ["a", "b", "c", "d", "e"];

describe("shuffle", () => {
  it("returns every item exactly once, without changing the input", () => {
    const input = [...ids];
    const result = shuffle(input, seededRandom(7));
    expect([...result].sort()).toEqual(ids);
    expect(input).toEqual(ids);
  });

  it("is repeatable with the same seed and varies across seeds", () => {
    expect(shuffle(ids, seededRandom(1))).toEqual(shuffle(ids, seededRandom(1)));
    const orders = new Set(
      [1, 2, 3, 4, 5, 6].map((seed) => shuffle(ids, seededRandom(seed)).join("")),
    );
    expect(orders.size).toBeGreaterThan(1);
  });

  it("swaps each item with one at or before it (Fisher–Yates)", () => {
    // rng 0 always picks index 0: i=4 swaps with 0, then 3 with 0, and so on.
    // Traced by hand: abcde → ebcda → dbcea → cbdea → bcdea.
    expect(shuffle(ids, fixedRandom(0))).toEqual(["b", "c", "d", "e", "a"]);
    // rng just under 1 always picks i itself: nothing moves.
    expect(shuffle(ids, fixedRandom(0.999))).toEqual(ids);
  });
});

describe("a test", () => {
  const start = () => startTest(ids, fixedRandom(0.999)); // order: a b c d e

  it("starts on the first question with no responses", () => {
    const state = start();
    expect(currentIndex(state)).toBe(0);
    expect(currentCardId(state)).toBe("a");
    expect(isTestFinished(state)).toBe(false);
  });

  it("records a grade and moves to the next question", () => {
    const state = recordResponse(start(), 0, 3, 7_000);
    expect(state.responses).toEqual([
      { cardId: "a", grade: 3, expired: false, clockMs: 7_000 },
    ]);
    expect(currentCardId(state)).toBe("b");
  });

  it("an expired question is graded 1 and marked expired", () => {
    const state = expire(start(), 0, 30_000);
    expect(state.responses).toEqual([
      { cardId: "a", grade: 1, expired: true, clockMs: 30_000 },
    ]);
    expect(currentCardId(state)).toBe("b");
  });

  it("ignores a response for any question but the current one", () => {
    const afterOne = recordResponse(start(), 0, 4, 1_000);
    // A timer for question 0 firing late, after question 0 was graded:
    expect(expire(afterOne, 0, 30_000)).toBe(afterOne);
    // A response for a question not reached yet:
    expect(recordResponse(afterOne, 3, 2, 1_000)).toBe(afterOne);
  });

  it("asks every card exactly once, then finishes and ignores more answers", () => {
    let state = start();
    for (let i = 0; i < ids.length; i++) state = recordResponse(state, i, 4, 1_000);
    expect(state.responses.map((r) => r.cardId)).toEqual(ids);
    expect(isTestFinished(state)).toBe(true);
    expect(currentCardId(state)).toBeNull();
    expect(recordResponse(state, ids.length, 4, 1_000)).toBe(state);
  });
});

describe("testScore", () => {
  const r = (grade: 1 | 2 | 3 | 4, expired = false) => ({ grade, expired });

  it("scores 4, 3, 2, 1 as 100, 80, 60, 40 percent, and expired as 0", () => {
    expect(testScore([r(4)])).toBe(100);
    expect(testScore([r(3)])).toBe(80);
    expect(testScore([r(2)])).toBe(60);
    expect(testScore([r(1)])).toBe(40);
    expect(testScore([r(1, true)])).toBe(0);
  });

  it("averages the questions and rounds to a whole percent", () => {
    // (100 + 40 + 0) / 3 = 46.67
    expect(testScore([r(4), r(1), r(1, true)])).toBe(47);
  });
});

describe("getResults", () => {
  it("averages the grades, counts each grade, and splits weak from strong", () => {
    let state = startTest(ids, fixedRandom(0.999)); // a b c d e
    state = recordResponse(state, 0, 4, 4_000); // a
    state = expire(state, 1, 30_000); // b: 1, expired
    state = recordResponse(state, 2, 2, 12_000); // c
    state = recordResponse(state, 3, 3, 8_000); // d
    state = recordResponse(state, 4, 4, 6_000); // e

    const results = getResults(state);
    expect(results.total).toBe(5);
    // (100 + 0 + 60 + 80 + 100) / 5
    expect(results.score).toBe(68);
    expect(results.average).toBeCloseTo((4 + 1 + 2 + 3 + 4) / 5); // 2.8
    expect(results.counts).toEqual({ 1: 1, 2: 1, 3: 1, 4: 2 });
    expect(results.needsWork.map((r) => r.cardId)).toEqual(["b", "c"]);
    expect(results.strong.map((r) => r.cardId)).toEqual(["a", "d", "e"]);
    expect(results.expired).toBe(1);
    expect(results.clockMs).toBe(60_000);
    expect(results.averageClockMs).toBe(12_000);
  });
});

describe("timer seconds", () => {
  it("accepts whole seconds from 10 to 300", () => {
    expect(isValidTimerSeconds(10)).toBe(true);
    expect(isValidTimerSeconds(300)).toBe(true);
    expect(isValidTimerSeconds(9)).toBe(false);
    expect(isValidTimerSeconds(301)).toBe(false);
    expect(isValidTimerSeconds(45.5)).toBe(false);
    expect(isValidTimerSeconds(NaN)).toBe(false);
  });

  it("reads ?timer=, falling back to 30 when missing or invalid", () => {
    expect(parseTimerSeconds("60")).toBe(60);
    expect(parseTimerSeconds(null)).toBe(30);
    expect(parseTimerSeconds("")).toBe(30);
    expect(parseTimerSeconds("abc")).toBe(30);
    expect(parseTimerSeconds("5")).toBe(30);
  });
});
