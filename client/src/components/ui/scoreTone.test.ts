import { describe, expect, it } from "vitest";
import { scoreTone } from "./scoreTone";

describe("scoreTone", () => {
  // Each band's lowest and highest score.
  it.each([
    [100, "green-100"], [90, "green-100"],
    [89, "green-0"], [80, "green-0"],
    [79, "yellow-100"], [70, "yellow-100"],
    [69, "orange-100"], [60, "orange-100"],
    [59, "red-0"], [40, "red-0"],
    [39, "red-100"], [0, "red-100"],
  ])("%i%% is %s", (score, color) => {
    expect(scoreTone(score)).toEqual({
      bar: `bg-${color}`,
      stroke: `stroke-${color}`,
      text: `text-${color}`,
    });
  });
});
