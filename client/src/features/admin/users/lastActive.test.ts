import { afterEach, describe, expect, it, vi } from "vitest";
import { formatLastActive } from "./lastActive";

// Noon on December 9, 2026, local time.
const NOW = new Date(2026, 11, 9, 12).getTime();
// A local time `days` calendar days before December 9, 2026.
const daysBefore = (days: number, hour = 12, minute = 0) =>
  new Date(2026, 11, 9 - days, hour, minute).getTime();

describe("formatLastActive", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("says Never for a student who has never been active", () => {
    expect(formatLastActive(null, NOW)).toBe("Never");
  });

  it("says Today for any time earlier the same calendar day", () => {
    expect(formatLastActive(NOW, NOW)).toBe("Today");
    expect(formatLastActive(daysBefore(0, 0, 0), NOW)).toBe("Today");
    expect(formatLastActive(daysBefore(0, 11, 59), NOW)).toBe("Today");
  });

  it("says Yesterday for any time the day before, even under 24 hours ago", () => {
    expect(formatLastActive(daysBefore(1), NOW)).toBe("Yesterday");
    expect(formatLastActive(daysBefore(1, 0, 0), NOW)).toBe("Yesterday");
    // 11 PM yesterday, seen at 1 AM: two hours, but a different day.
    expect(
      formatLastActive(
        daysBefore(1, 23, 0),
        new Date(2026, 11, 9, 1).getTime(),
      ),
    ).toBe("Yesterday");
  });

  it("counts calendar days, not 24-hour blocks", () => {
    // 47 hours earlier, but two calendar days.
    expect(
      formatLastActive(
        daysBefore(2, 0, 30),
        new Date(2026, 11, 9, 23, 30).getTime(),
      ),
    ).toBe("2 days ago");
    // 25 hours earlier is still only one calendar day back when it spans
    // just one midnight.
    expect(
      formatLastActive(daysBefore(1, 22), new Date(2026, 11, 9, 23).getTime()),
    ).toBe("Yesterday");
  });

  it("says N days ago from 2 to 29 days", () => {
    expect(formatLastActive(daysBefore(2), NOW)).toBe("2 days ago");
    expect(formatLastActive(daysBefore(5), NOW)).toBe("5 days ago");
    expect(formatLastActive(daysBefore(29), NOW)).toBe("29 days ago");
    expect(formatLastActive(daysBefore(29, 0, 0), NOW)).toBe("29 days ago");
  });

  it("shows the short date from 30 days on", () => {
    // 30 days before December 9 is November 9.
    expect(formatLastActive(daysBefore(30), NOW)).toBe("Nov 9, 2026");
    expect(formatLastActive(daysBefore(30, 23, 59), NOW)).toBe("Nov 9, 2026");
    expect(formatLastActive(new Date(2026, 9, 30, 8).getTime(), NOW)).toBe(
      "Oct 30, 2026",
    );
    expect(formatLastActive(new Date(2025, 11, 31, 8).getTime(), NOW)).toBe(
      "Dec 31, 2025",
    );
  });

  it("counts across a daylight saving change as whole days", () => {
    // US clocks went back on November 1, 2026 and forward on March 8, 2026.
    // Where the machine has no daylight saving, these are plain days.
    expect(
      formatLastActive(
        new Date(2026, 9, 31, 12).getTime(),
        new Date(2026, 10, 2, 12).getTime(),
      ),
    ).toBe("2 days ago");
    expect(
      formatLastActive(
        new Date(2026, 2, 7, 23).getTime(),
        new Date(2026, 2, 8, 0, 30).getTime(),
      ),
    ).toBe("Yesterday");
    expect(
      formatLastActive(
        new Date(2026, 2, 8, 0, 30).getTime(),
        new Date(2026, 2, 8, 23, 30).getTime(),
      ),
    ).toBe("Today");
  });

  it("counts across a month and a year boundary", () => {
    expect(
      formatLastActive(
        new Date(2026, 11, 31, 22).getTime(),
        new Date(2027, 0, 1, 2).getTime(),
      ),
    ).toBe("Yesterday");
    expect(
      formatLastActive(
        new Date(2026, 10, 30, 12).getTime(),
        new Date(2026, 11, 3, 12).getTime(),
      ),
    ).toBe("3 days ago");
  });

  it("says Today for a time later than now rather than a negative count", () => {
    expect(formatLastActive(NOW + 60_000, NOW)).toBe("Today");
  });

  it("uses the current time when no now is given", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(NOW);
    expect(formatLastActive(daysBefore(1))).toBe("Yesterday");
    expect(formatLastActive(daysBefore(0, 1))).toBe("Today");
  });
});
