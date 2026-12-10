import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import ProfileStats from "./ProfileStats";

const STATS = [
  { label: "Last Active", value: "Yesterday" },
  { label: "Tests Taken", value: 1234 },
  { label: "Questions Answered", value: 1234567 },
  { label: "Questions Mastered", value: 0 },
];

// Each label with the figure shown under it, in order.
const pairs = () =>
  screen
    .getAllByRole("term")
    .map((dt) => [dt.textContent, dt.nextElementSibling?.textContent]);

describe("ProfileStats", () => {
  it("shows each label with its figure, numbers with thousands separators", () => {
    render(<ProfileStats stats={STATS} />);
    expect(pairs()).toEqual([
      ["Last Active", "Yesterday"],
      ["Tests Taken", "1,234"],
      ["Questions Answered", "1,234,567"],
      ["Questions Mastered", "0"],
    ]);
  });

  it("pairs each label with its figure in a description list", () => {
    render(<ProfileStats stats={STATS} />);
    for (const dt of screen.getAllByRole("term")) {
      expect(dt.tagName).toBe("DT");
      expect(dt.nextElementSibling?.tagName).toBe("DD");
    }
    expect(screen.getAllByRole("definition")).toHaveLength(4);
  });

  it("shows the same content in the flat look as in tiles", () => {
    const { container } = render(<ProfileStats stats={STATS} variant="flat" />);
    expect(within(container).getAllByRole("term")).toHaveLength(4);
    expect(pairs()).toEqual([
      ["Last Active", "Yesterday"],
      ["Tests Taken", "1,234"],
      ["Questions Answered", "1,234,567"],
      ["Questions Mastered", "0"],
    ]);
  });

  it("shows text as given, even if it looks like a number", () => {
    render(<ProfileStats stats={[{ label: "Code", value: "1000" }]} />);
    expect(pairs()).toEqual([["Code", "1000"]]);
  });
});
