// The dashboard's activity calendars and streaks: plain functions over the
// times sessions ended (epoch milliseconds), so the study calendar and the
// test calendar share them. Days are calendar days in the user's local
// time zone. `now` is passed in, so tests can fix the date.

// How many weeks each calendar shows, ending with the current week.
export const CALENDAR_WEEKS = 26;

export interface ActivityDay {
  // Local date as YYYY-MM-DD, e.g. "2026-12-08".
  date: string;
  // Sessions that ended that day.
  count: number;
  // After today: drawn as an empty space, not as a day with no activity.
  future: boolean;
}

const pad = (n: number) => String(n).padStart(2, "0");

// The local calendar day a moment falls on, as YYYY-MM-DD.
export function dayKey(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// The day `offset` days from `key`'s day. Built from the date's parts
// rather than adding 24 hours, which goes wrong across daylight saving
// changes.
function addDays(key: string, offset: number): string {
  const [y, m, d] = key.split("-").map(Number);
  return dayKey(new Date(y, m - 1, d + offset).getTime());
}

// How many sessions ended on each day.
function countByDay(timestamps: readonly number[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const ms of timestamps) {
    const key = dayKey(ms);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}

// The calendar grid: one array per week, oldest first, each running Sunday
// to Saturday (GitHub's layout: weeks are columns, days are rows). The last
// week holds today; its days after today are marked `future`.
export function getActivityWeeks(
  timestamps: readonly number[],
  now: number,
  weeks = CALENDAR_WEEKS,
): ActivityDay[][] {
  const counts = countByDay(timestamps);
  const today = dayKey(now);
  // The Sunday that starts the first week shown.
  const start = addDays(today, -new Date(now).getDay() - (weeks - 1) * 7);

  return Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const date = addDays(start, w * 7 + d);
      // YYYY-MM-DD strings sort the same way as the dates they name.
      const future = date > today;
      return { date, count: future ? 0 : (counts.get(date) ?? 0), future };
    }),
  );
}

export interface Streaks {
  // Consecutive active days ending today, or ending yesterday if today has
  // no activity yet: a streak isn't broken until a whole day passes without
  // a session.
  current: number;
  // The most consecutive active days ever, the current run included.
  longest: number;
}

export function getStreaks(
  timestamps: readonly number[],
  now: number,
): Streaks {
  const active = new Set(timestamps.map(dayKey));

  const today = dayKey(now);
  let day = active.has(today) ? today : addDays(today, -1);
  let current = 0;
  while (active.has(day)) {
    current++;
    day = addDays(day, -1);
  }

  // Walk the active days in order, extending the run while each day
  // follows the one before it.
  let longest = 0;
  let run = 0;
  let previous: string | null = null;
  for (const key of [...active].sort()) {
    run = previous !== null && addDays(previous, 1) === key ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = key;
  }

  return { current, longest };
}
