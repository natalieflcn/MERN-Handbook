import { useId } from "react";
import { formatTakenDate } from "../../test/formatTakenAt";
import { plural } from "../plural";
import type { ActivityDay } from "../activity";
import type { Activity } from "../loader";

// Cell colors from no activity to the most. A day's level is its count,
// capped at the last one. Written out in full so Tailwind can find them.
const LEVELS = [
  "bg-line-200",
  "bg-green-200",
  "bg-green-100/70",
  "bg-green-100",
  "bg-green-0",
];

const monthFormat = new Intl.DateTimeFormat("en-US", { month: "short" });

// "2026-12-08" as a local Date (new Date("2026-12-08") would read it as UTC
// midnight, which is the day before west of London).
function toDate(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

// A GitHub-style calendar of one kind of activity: a column per week, a
// row per weekday (Sunday at the top), the current week on the right. The
// current streak sits in the header, the longest under the grid. `unit`
// names one session ("test").
//
// For the whole platform (the admin dashboard), `perLevel` is how many
// sessions one color step stands for (a student's 1 would make every busy
// day the darkest green), and `totalNoun` shows the total under the grid
// instead of the streaks: "483 tests taken in 26 weeks", where totalNoun(n)
// gives "tests taken" (or "test taken" for 1).
//
// The cells are a picture: hovering one shows its day in a title, but a
// screen reader gets the summary in the grid's label instead of 182 cells.
function ActivityCalendar({
  title,
  unit,
  activity,
  perLevel = 1,
  totalNoun,
}: {
  title: string;
  unit: string;
  activity: Activity;
  perLevel?: number;
  totalNoun?: (n: number) => string;
}) {
  const headingId = useId();
  const { weeks, streaks } = activity;
  const days = weeks.flat().filter((d) => !d.future);
  const activeDays = days.filter((d) => d.count > 0).length;
  const total = days.reduce((sum, d) => sum + d.count, 0);

  return (
    <section
      aria-labelledby={headingId}
      className="rounded-[20px] border border-line-200 bg-surface-100 p-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2
          id={headingId}
          className="font-display text-xl font-semibold text-light-0"
        >
          {title}
        </h2>
        {!totalNoun && (
          <p className="text-[14px] text-muted-100">
            Current Streak{" "}
            <span className="font-semibold text-light-0">
              {plural(streaks.current, "day")}
            </span>
          </p>
        )}
      </div>

      <div
        role="img"
        aria-label={`${title}: active on ${plural(activeDays, "day")} in the last ${weeks.length} weeks`}
        className="mt-4 grid gap-[3px] text-[11px] text-muted-200"
        style={{
          gridTemplateColumns: `auto repeat(${weeks.length}, minmax(0, 1fr))`,
        }}
      >
        {/* Row 1: month names, over the first week that starts in a new
            month. Column 1 is the weekday labels' column. */}
        <span />
        {weeks.map((week, w) => {
          const month = toDate(week[0].date).getMonth();
          const isNew =
            w > 0 && month !== toDate(weeks[w - 1][0].date).getMonth();
          return (
            <span key={week[0].date} className="whitespace-nowrap">
              {isNew ? monthFormat.format(toDate(week[0].date)) : ""}
            </span>
          );
        })}

        {/* Rows 2–8: a weekday label (Mon, Wed, Fri only, like GitHub),
            then that weekday in every week. */}
        {[0, 1, 2, 3, 4, 5, 6].map((d) => (
          <Weekday
            key={d}
            day={d}
            weeks={weeks}
            unit={unit}
            perLevel={perLevel}
          />
        ))}
      </div>

      {/* Below the grid: the longest streak (or the total) on the left,
          the legend on the right. */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        {totalNoun ? (
          <p className="text-[14px] text-muted-100">
            <span className="font-semibold text-light-0">
              {total.toLocaleString("en-US")}
            </span>{" "}
            {totalNoun(total)} in {weeks.length} weeks
          </p>
        ) : (
          <p className="text-[14px] text-muted-100">
            Longest Streak{" "}
            <span className="font-semibold text-light-0">
              {plural(streaks.longest, "day")}
            </span>
          </p>
        )}
        <div
          aria-hidden="true"
          className="flex items-center gap-[3px] text-[11px] text-muted-200"
        >
          <span className="mr-1">Less</span>
          {LEVELS.map((color) => (
            <span key={color} className={`size-2.5 rounded-[2px] ${color}`} />
          ))}
          <span className="ml-1">More</span>
        </div>
      </div>
    </section>
  );
}

const WEEKDAY_LABELS = ["", "Mon", "", "Wed", "", "Fri", ""];

function Weekday({
  day,
  weeks,
  unit,
  perLevel,
}: {
  day: number;
  weeks: ActivityDay[][];
  unit: string;
  perLevel: number;
}) {
  return (
    <>
      <span className="self-center pr-1.5 leading-none">
        {WEEKDAY_LABELS[day]}
      </span>
      {weeks.map((week) => {
        const { date, count, future } = week[day];
        if (future) return <span key={date} />;
        // Rounded up, so any activity at all is at least the first green.
        const level = Math.min(Math.ceil(count / perLevel), LEVELS.length - 1);
        return (
          <span
            key={date}
            title={`${count === 0 ? `No ${unit}s` : plural(count, unit)} · ${formatTakenDate(toDate(date).getTime())}`}
            className={`aspect-square rounded-[2px] ${LEVELS[level]}`}
          />
        );
      })}
    </>
  );
}

export default ActivityCalendar;
