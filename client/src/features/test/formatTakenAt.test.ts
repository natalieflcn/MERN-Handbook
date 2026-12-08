import { describe, expect, it } from "vitest";
import { ordinalSuffix, takenAtParts } from "./formatTakenAt";

describe("ordinalSuffix", () => {
  it.each([
    [1, "st"], [2, "nd"], [3, "rd"], [4, "th"],
    [11, "th"], [12, "th"], [13, "th"],
    [21, "st"], [22, "nd"], [23, "rd"], [30, "th"], [31, "st"],
  ])("%i → %s", (n, suffix) => {
    expect(ordinalSuffix(n)).toBe(suffix);
  });
});

describe("takenAtParts", () => {
  it("splits a time into the dialog title's parts", () => {
    const ms = new Date(2026, 11, 5, 11, 14).getTime(); // local time
    expect(takenAtParts(ms)).toEqual({
      month: "December",
      day: 5,
      suffix: "th",
      year: 2026,
      time: "11:14 AM",
    });
  });
});
