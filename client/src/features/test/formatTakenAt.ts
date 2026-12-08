// When a test was taken, in the three forms the test history uses. English
// only, like the rest of the app (the ordinal suffixes are English).

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});
const timeFormat = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
});
const monthFormat = new Intl.DateTimeFormat("en-US", { month: "long" });

// "Dec 8, 2026", for the table's date line.
export function formatTakenDate(ms: number): string {
  return dateFormat.format(ms);
}

// "11:19 AM", the muted line under the date.
export function formatTakenTime(ms: number): string {
  return timeFormat.format(ms);
}

// 1 → "st", 2 → "nd", 3 → "rd", everything else "th", except 11–13 ("th").
export function ordinalSuffix(n: number): string {
  if (n % 100 >= 11 && n % 100 <= 13) return "th";
  return { 1: "st", 2: "nd", 3: "rd" }[n % 10] ?? "th";
}

// The parts of "December 5th, 2026 at 11:14 AM", so the dialog title can
// raise the suffix: {month} {day}<sup>{suffix}</sup>, {year} at {time}.
export function takenAtParts(ms: number) {
  const date = new Date(ms);
  const day = date.getDate();
  return {
    month: monthFormat.format(ms),
    day,
    suffix: ordinalSuffix(day),
    year: date.getFullYear(),
    time: formatTakenTime(ms),
  };
}
