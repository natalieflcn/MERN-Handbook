const DAY_MS = 24 * 60 * 60 * 1000;

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

// Midnight at the start of `ms`'s day, local time.
function startOfDay(ms: number): number {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

// When a student last took a test or finished a study session, for their
// profile: "Today", "Yesterday", "5 days ago" for the last month, then the
// date ("Oct 30, 2026"). "Never" before their first. Days are calendar
// days, so 11 PM yesterday is "Yesterday" even at 1 AM.
export function formatLastActive(at: number | null, now = Date.now()): string {
  if (at === null) return "Never";
  // Rounded: a day with a daylight saving change is 23 or 25 hours long.
  const days = Math.round((startOfDay(now) - startOfDay(at)) / DAY_MS);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days} days ago`;
  return dateFormat.format(at);
}
