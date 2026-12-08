import { describe, expect, it } from "vitest";
import { dayKey, getActivityWeeks, getStreaks } from "./activity";

// A local time in 2026 (month is 1-based here), noon unless given.
const at = (month: number, day: number, hour = 12, minute = 0) =>
  new Date(2026, month - 1, day, hour, minute).getTime();

// Tuesday, December 8th, 2026.
const now = at(12, 8, 15);

describe("dayKey", () => {
  it("names the local calendar day, so late night and just after midnight differ", () => {
    expect(dayKey(at(12, 7, 23, 59))).toBe("2026-12-07");
    expect(dayKey(at(12, 8, 0, 1))).toBe("2026-12-08");
  });
});

describe("getActivityWeeks", () => {
  const weeks = getActivityWeeks(
    [at(12, 8, 9), at(12, 8, 18), at(12, 1), at(6, 14), at(6, 13)],
    now,
  );
  const days = weeks.flat();

  it("shows 26 weeks of Sunday to Saturday, ending with this week", () => {
    expect(weeks).toHaveLength(26);
    for (const week of weeks) expect(week).toHaveLength(7);
    expect(weeks[0][0].date).toBe("2026-06-14"); // a Sunday
    expect(weeks[25][0].date).toBe("2026-12-06"); // this week's Sunday
    expect(weeks[25][6].date).toBe("2026-12-12"); // and Saturday
  });

  it("runs day after day with none skipped or repeated, across the daylight saving change", () => {
    for (let i = 1; i < days.length; i++) {
      const [y, m, d] = days[i - 1].date.split("-").map(Number);
      expect(days[i].date).toBe(dayKey(new Date(y, m - 1, d + 1).getTime()));
    }
  });

  it("counts sessions per day, leaving out anything before the first week", () => {
    const count = (date: string) => days.find((d) => d.date === date)?.count;
    expect(count("2026-12-08")).toBe(2);
    expect(count("2026-12-01")).toBe(1);
    expect(count("2026-06-14")).toBe(1);
    expect(count("2026-12-07")).toBe(0);
    expect(days.some((d) => d.date === "2026-06-13")).toBe(false);
  });

  it("marks the days after today as future", () => {
    expect(weeks[25].map((d) => d.future)).toEqual([
      false, false, false, // Sunday to today, Tuesday
      true, true, true, true,
    ]);
  });

  it("uses the week count it's given", () => {
    expect(getActivityWeeks([], now, 4)[0][0].date).toBe("2026-11-15");
  });
});

describe("getStreaks", () => {
  it("counts the current streak through today", () => {
    expect(getStreaks([at(12, 8), at(12, 7), at(12, 6)], now).current).toBe(3);
  });

  it("keeps the streak alive through yesterday while today has no activity yet", () => {
    expect(getStreaks([at(12, 7), at(12, 6)], now).current).toBe(2);
  });

  it("ends the streak once a whole day passes without activity", () => {
    expect(getStreaks([at(12, 6), at(12, 5)], now).current).toBe(0);
  });

  it("counts a day once, however many sessions it had", () => {
    expect(getStreaks([at(12, 8, 9), at(12, 8, 18)], now)).toEqual({ current: 1, longest: 1 });
  });

  it("runs across a month boundary", () => {
    expect(getStreaks([at(12, 1), at(11, 30), at(11, 29)], now).longest).toBe(3);
  });

  it("finds the longest run, past or current", () => {
    // Five days around the November 1st clock change, then three now.
    const past = [at(10, 30), at(10, 31), at(11, 1), at(11, 2), at(11, 3)];
    const recent = [at(12, 6), at(12, 7), at(12, 8)];
    expect(getStreaks([...recent, ...past], now)).toEqual({ current: 3, longest: 5 });
    expect(getStreaks(recent, now)).toEqual({ current: 3, longest: 3 });
  });

  it("is zero with no activity", () => {
    expect(getStreaks([], now)).toEqual({ current: 0, longest: 0 });
  });
});
