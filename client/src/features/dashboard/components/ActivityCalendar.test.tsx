import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import ActivityCalendar from "./ActivityCalendar";
import { getActivityWeeks } from "../activity";
import type { Streaks } from "../activity";

// Tuesday, December 8, 2026 at noon, local time. The last week runs Sun
// Dec 6 to Sat Dec 12, so Wed–Sat (4 days) are in the future.
const NOW = new Date(2026, 11, 8, 12).getTime();
const at = (day: number, month = 11) =>
  new Date(2026, month, day, 10).getTime();

function setup(
  timestamps: number[],
  streaks: Streaks = { current: 0, longest: 0 },
) {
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
    expect(
      screen.getByRole("region", { name: "Test Streak" }),
    ).toBeInTheDocument();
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
      screen.getByRole("img", {
        name: "Test Streak: active on 3 days in the last 26 weeks",
      }),
    ).toBeInTheDocument();
  });

  it("uses the singular for one active day", () => {
    setup([at(7)]);
    expect(
      screen.getByRole("img", { name: /active on 1 day in/ }),
    ).toBeInTheDocument();
  });

  it("shows the current streak in the header and the longest below", () => {
    setup([], { current: 1, longest: 3 });
    expect(screen.getByText(/^Current Streak/)).toHaveTextContent(
      "Current Streak 1 day",
    );
    expect(screen.getByText(/^Longest Streak/)).toHaveTextContent(
      "Longest Streak 3 days",
    );
  });

  it("shows the legend from Less to More", () => {
    setup([]);
    expect(screen.getByText("Less")).toBeInTheDocument();
    expect(screen.getByText("More")).toBeInTheDocument();
  });

  it("labels the months, and Mon, Wed and Fri", () => {
    setup([]);
    for (const label of [
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
      "Mon",
      "Wed",
      "Fri",
    ]) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
    // The first week (starting Sun Jun 14) gets no label: it isn't where
    // June begins.
    expect(screen.queryByText("Jun")).not.toBeInTheDocument();
  });
});

// The admin dashboard's platform-wide calendars: several sessions per
// shade, and the total under the grid instead of the streaks.
const testNoun = (n: number) => (n === 1 ? "test taken" : "tests taken");

describe("ActivityCalendar for the whole platform", () => {
  function setupPlatform(
    timestamps: number[],
    {
      perLevel,
      totalNoun,
      unit = "test",
    }: {
      perLevel?: number;
      totalNoun?: (n: number) => string;
      unit?: string;
    } = {},
  ) {
    render(
      <ActivityCalendar
        title="Test Activity"
        unit={unit}
        activity={{
          weeks: getActivityWeeks(timestamps, NOW),
          streaks: { current: 2, longest: 5 },
        }}
        perLevel={perLevel}
        totalNoun={totalNoun}
      />,
    );
    return Array.from(document.querySelectorAll<HTMLElement>("[title]"));
  }

  const times = (count: number, day: number) => Array(count).fill(at(day));

  it("shades one level per `perLevel` sessions, rounding up", () => {
    const cells = setupPlatform(
      [
        ...times(1, 1),
        ...times(2, 2),
        ...times(3, 3),
        ...times(4, 4),
        ...times(5, 5),
        ...times(7, 6),
      ],
      { perLevel: 2 },
    );
    expect(cellFor(cells, "Dec 7, 2026")).toHaveClass("bg-line-200");
    expect(cellFor(cells, "Dec 1, 2026")).toHaveClass("bg-green-200");
    expect(cellFor(cells, "Dec 2, 2026")).toHaveClass("bg-green-200");
    expect(cellFor(cells, "Dec 3, 2026")).toHaveClass("bg-green-100/70");
    expect(cellFor(cells, "Dec 4, 2026")).toHaveClass("bg-green-100/70");
    expect(cellFor(cells, "Dec 5, 2026")).toHaveClass("bg-green-100");
    expect(cellFor(cells, "Dec 6, 2026")).toHaveClass("bg-green-0");
  });

  it("caps the shade at the darkest level", () => {
    const cells = setupPlatform(times(40, 3), { perLevel: 2 });
    expect(cellFor(cells, "Dec 3, 2026")).toHaveClass("bg-green-0");
  });

  it("still gives a single session the first green with a large perLevel", () => {
    const cells = setupPlatform(times(1, 3), { perLevel: 10 });
    expect(cellFor(cells, "Dec 3, 2026")).toHaveClass("bg-green-200");
  });

  it("keeps each day's real count in its hover text", () => {
    const cells = setupPlatform(times(3, 3), { perLevel: 2 });
    expect(cellFor(cells, "Dec 3, 2026").title).toBe("3 tests · Dec 3, 2026");
  });

  it("shades one level per session by default", () => {
    const cells = setupPlatform([...times(2, 2), ...times(3, 3)]);
    expect(cellFor(cells, "Dec 2, 2026")).toHaveClass("bg-green-100/70");
    expect(cellFor(cells, "Dec 3, 2026")).toHaveClass("bg-green-100");
  });

  // The header row: the title and whatever sits beside it.
  const header = () =>
    screen.getByRole("heading", { name: "Test Activity" }).parentElement!;
  // The line under the grid, left of the legend.
  const footer = () => screen.getByText("Less").parentElement!.parentElement!;

  it("shows the streaks without a totalNoun, the current one in the header", () => {
    setupPlatform([]);
    expect(within(header()).getByText(/^Current Streak/)).toHaveTextContent(
      "Current Streak 2 days",
    );
    expect(within(footer()).getByText(/^Longest Streak/)).toHaveTextContent(
      "Longest Streak 5 days",
    );
    expect(screen.queryByText(/in 26 weeks/)).not.toBeInTheDocument();
  });

  it("with a totalNoun, shows only the title in the header and no streaks anywhere", () => {
    setupPlatform([at(3)], { totalNoun: testNoun });
    expect(header()).toHaveTextContent(/^Test Activity$/);
    expect(screen.queryByText(/Streak/)).not.toBeInTheDocument();
  });

  it("puts the total where Longest Streak was, left of the legend", () => {
    setupPlatform([...times(3, 3), ...times(2, 7), at(1, 6)], {
      totalNoun: testNoun,
    });
    const total = screen.getByText(/in 26 weeks/);
    expect(total).toHaveTextContent("6 tests taken in 26 weeks");
    expect(footer()).toContainElement(total);
    expect(footer().firstElementChild).toBe(total);
    expect(screen.getByText("Less")).toBeInTheDocument();
    expect(screen.getByText("More")).toBeInTheDocument();
  });

  it("puts the number in its own bold span", () => {
    setupPlatform([...times(3, 3), ...times(2, 7)], { totalNoun: testNoun });
    const number = within(screen.getByText(/in 26 weeks/)).getByText("5");
    expect(number.tagName).toBe("SPAN");
    expect(number).toHaveClass("font-semibold");
  });

  it("separates thousands in the total", () => {
    setupPlatform(times(1234, 3), { totalNoun: testNoun });
    expect(screen.getByText(/in 26 weeks/)).toHaveTextContent(
      "1,234 tests taken in 26 weeks",
    );
  });

  it("passes the total to totalNoun, so one reads in the singular", () => {
    setupPlatform([at(3)], { totalNoun: testNoun });
    expect(screen.getByText(/in 26 weeks/)).toHaveTextContent(
      "1 test taken in 26 weeks",
    );
  });

  it("leaves sessions outside the calendar or in the future out of the total", () => {
    setupPlatform(
      [
        at(3),
        at(1, 0), // Jan 1, 2026: before the first week shown
        at(10), // Dec 10: after today
        at(12), // Dec 12: the last day of the current week
      ],
      { totalNoun: testNoun },
    );
    expect(screen.getByText(/in 26 weeks/)).toHaveTextContent(
      "1 test taken in 26 weeks",
    );
  });

  it("counts today's sessions in the total", () => {
    setupPlatform([new Date(2026, 11, 8, 9).getTime()], {
      totalNoun: testNoun,
    });
    expect(screen.getByText(/in 26 weeks/)).toHaveTextContent(
      "1 test taken in 26 weeks",
    );
  });

  it("shows a total of 0 for no sessions", () => {
    setupPlatform([], {
      totalNoun: (n) => (n === 1 ? "study session" : "study sessions"),
    });
    expect(screen.getByText(/in 26 weeks/)).toHaveTextContent(
      "0 study sessions in 26 weeks",
    );
  });

  it("still sums up the active days for screen readers", () => {
    setupPlatform([...times(3, 3), at(7)], {
      totalNoun: testNoun,
      perLevel: 2,
    });
    expect(
      screen.getByRole("img", {
        name: "Test Activity: active on 2 days in the last 26 weeks",
      }),
    ).toBeInTheDocument();
  });
});
