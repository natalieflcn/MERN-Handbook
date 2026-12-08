import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import ActivityCalendar from "./ActivityCalendar";
import { getActivityWeeks } from "../activity";
import type { Streaks } from "../activity";

// Tuesday, December 8, 2026 at noon, local time. The last week runs Sun
// Dec 6 to Sat Dec 12, so Wed–Sat (4 days) are in the future.
const NOW = new Date(2026, 11, 8, 12).getTime();
const at = (day: number, month = 11) => new Date(2026, month, day, 10).getTime();

function setup(timestamps: number[], streaks: Streaks = { current: 0, longest: 0 }) {
  render(
    <ActivityCalendar
      title="Test Streak"
      unit="test"
      activity={{ weeks: getActivityWeeks(timestamps, NOW), streaks }}
    />,
  );
  // Day cells are the only elements with a title.
  return Array.from(document.querySelectorAll<HTMLElement>("[title]"));
}

const cellFor = (cells: HTMLElement[], date: string) =>
  cells.find((c) => c.title.endsWith(date))!;

describe("ActivityCalendar", () => {
  it("is a section named by its title", () => {
    setup([]);
    expect(screen.getByRole("region", { name: "Test Streak" })).toBeInTheDocument();
  });

  it("draws 26 weeks of past days and leaves the future blank", () => {
    const cells = setup([]);
    expect(cells).toHaveLength(26 * 7 - 4);
    expect(cellFor(cells, "Dec 8, 2026")).toBeDefined();
    expect(cells.some((c) => c.title.endsWith("Dec 9, 2026"))).toBe(false);
  });

  it("says each day's count and date on hover", () => {
    const cells = setup([at(3), at(3), at(7)]);
    expect(cellFor(cells, "Dec 3, 2026").title).toBe("2 tests · Dec 3, 2026");
    expect(cellFor(cells, "Dec 7, 2026").title).toBe("1 test · Dec 7, 2026");
    expect(cellFor(cells, "Dec 5, 2026").title).toBe("No tests · Dec 5, 2026");
  });

  it("shades days by count, capped at the darkest level", () => {
    const cells = setup([at(7), ...Array(9).fill(at(3))]);
    expect(cellFor(cells, "Dec 5, 2026")).toHaveClass("bg-line-200");
    expect(cellFor(cells, "Dec 7, 2026")).toHaveClass("bg-green-200");
    expect(cellFor(cells, "Dec 3, 2026")).toHaveClass("bg-green-0");
  });

  it("sums up the active days for screen readers", () => {
    setup([at(3), at(3), at(7), at(1, 6)]);
    expect(
      screen.getByRole("img", { name: "Test Streak: active on 3 days in the last 26 weeks" }),
    ).toBeInTheDocument();
  });

  it("uses the singular for one active day", () => {
    setup([at(7)]);
    expect(screen.getByRole("img", { name: /active on 1 day in/ })).toBeInTheDocument();
  });

  it("shows the current streak in the header and the longest below", () => {
    setup([], { current: 1, longest: 3 });
    expect(screen.getByText(/^Current Streak/)).toHaveTextContent("Current Streak 1 day");
    expect(screen.getByText(/^Longest Streak/)).toHaveTextContent("Longest Streak 3 days");
  });

  it("labels the months, and Mon, Wed and Fri", () => {
    setup([]);
    for (const label of ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec", "Mon", "Wed", "Fri"]) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
    // The first week (starting Sun Jun 14) gets no label: it isn't where
    // June begins.
    expect(screen.queryByText("Jun")).not.toBeInTheDocument();
  });
});
