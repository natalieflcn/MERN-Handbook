import { describe, expect, it } from "vitest";
import type { Grade } from "./leitner";
import { startingBoxes } from "./startingBoxes";

const test = (grades: Record<string, Grade>) => ({
  responses: Object.entries(grades).map(([cardId, grade]) => ({ cardId, grade })),
});

describe("startingBoxes", () => {
  it("is empty with no tests, so every card starts in Box 1", () => {
    expect(startingBoxes([])).toEqual({});
  });

  it("starts each card in the box of its grade, capping a 4 at Box 3", () => {
    expect(startingBoxes([test({ a: 1, b: 2, c: 3, d: 4 })])).toEqual({
      a: 1,
      b: 2,
      c: 3,
      d: 3,
    });
  });

  it("uses each card's most recent grade (tests are newest first)", () => {
    const newest = test({ a: 4 });
    const older = test({ a: 1, b: 2 });
    // a: the newest test's 4 (capped to 3); b: only the older test has it.
    expect(startingBoxes([newest, older])).toEqual({ a: 3, b: 2 });
  });
});
