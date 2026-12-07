import { useId } from "react";
import { MAX_ANSWERS, type SessionProgress } from "../leitner/leitner";

const cards = (n: number) => `${n} ${n === 1 ? "card" : "cards"}`;

interface SessionStatsProps {
  progress: SessionProgress;
  className?: string;
}

// Live numbers for this session: cards left, mastered and retired. The
// current card's tries are shown on the card itself. Boxes are internal to
// the draw and deliberately never shown.
function SessionStats({ progress, className = "" }: SessionStatsProps) {
  const { total, remaining, mastered, retired, answers } = progress;
  const percent = (n: number) => `${(n / total) * 100}%`;
  const headingId = useId();

  return (
    <section
      aria-labelledby={headingId}
      className={`rounded-[20px] border border-line-200 bg-surface-100 p-5 ${className}`}
    >
      <h2 id={headingId} className="sr-only">
        Session progress
      </h2>

      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <p className="font-display text-lg font-semibold text-light-0">
          {remaining} of {cards(total)} remaining
        </p>
        <p className="font-mono text-[12px] text-muted-200">
          {answers} {answers === 1 ? "answer" : "answers"} given
        </p>
      </div>

      {/* The legend below carries the same numbers, so the bar is hidden
          from screen readers. */}
      <div
        aria-hidden="true"
        className="mt-3 flex h-2 overflow-hidden rounded-full bg-surface-300"
      >
        <div
          className="bg-orange-100 motion-safe:transition-[width] motion-safe:duration-500"
          style={{ width: percent(retired) }}
        />
        <div
          className="bg-green-100 motion-safe:transition-[width] motion-safe:duration-500"
          style={{ width: percent(mastered) }}
        />
      </div>

      <ul className="mt-3 flex flex-wrap gap-x-25 gap-y-1 text-[13px] text-muted-100">
        <li className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="size-2 rounded-full bg-orange-100"
          />
          {cards(retired)} retired
        </li>
        <li className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="size-2 rounded-full bg-green-100"
          />
          {cards(mastered)} mastered
        </li>
      </ul>
      <p className="mt-2 text-[12px] text-muted-200">
        A card is <strong>retired</strong> after {MAX_ANSWERS} tries.
      </p>
    </section>
  );
}

export default SessionStats;
