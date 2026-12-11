import { describe, expect, it } from "vitest";
import { startingBoxes } from "./startingBoxes";

describe("startingBoxes", () => {
  it("leaves out cards with no grade, so they start in Box 1", () => {
    expect(startingBoxes([{ id: "a", lastGrade: null }])).toEqual({});
  });

  it("starts each card in the box of its grade, capping a 4 at Box 3", () => {
    expect(
      startingBoxes([
        { id: "a", lastGrade: 1 },
        { id: "b", lastGrade: 2 },
        { id: "c", lastGrade: 3 },
        { id: "d", lastGrade: 4 },
      ]),
    ).toEqual({ a: 1, b: 2, c: 3, d: 3 });
  });
});
