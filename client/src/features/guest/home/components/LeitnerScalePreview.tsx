// How each Study Mode grade affects the next card, for the Study section of the
// landing page. Built as a real list (not an image) so screen readers can read
// each grade and what it does.
//
// The wording and colors come from the same GRADE_OPTIONS the Study session
// uses, so the landing page always matches the real app.

import { GRADE_OPTIONS } from "../../../study/grades";
import { MAX_ANSWERS } from "../../../study/leitner/leitner";

interface LeitnerScalePreviewProps {
  className?: string;
}

function LeitnerScalePreview({ className = "" }: LeitnerScalePreviewProps) {
  return (
    <div
      className={`min-w-0 rounded-[20px] border border-line-200 bg-surface-100 p-6 sm:p-7 ${className}`}
    >
      <p className="font-display text-lg leading-snug  text-light-0">
        Grade yourself on how well you know the answer
      </p>

      <ol
        aria-label="How each grade affects the next card"
        className="mt-5 flex flex-col gap-3"
      >
        {GRADE_OPTIONS.map((g) => (
          <li
            key={g.value}
            // Mastered is the goal: a soft breathing glow draws the eye to it.
            className={`flex items-center gap-3.5 rounded-xl border p-3 ${g.chipClass} ${
              g.value === 4 ? "motion-safe:animate-pulse-glow" : ""
            }`}
          >
            <span
              aria-hidden="true"
              className={`grid size-11 flex-none place-items-center rounded-[10px] font-display text-2xl font-bold text-dark-200 ${g.fillClass}`}
            >
              {g.value}
            </span>
            <span className="min-w-0">
              <span className="block text-[15px] leading-snug text-light-0">
                <span className="sr-only">Grade {g.value}: </span>
                {g.description}
              </span>
              <span
                className={`mt-1 block text-[13px] leading-snug font-semibold ${g.numberClass}`}
              >
                {g.effect}
              </span>
            </span>
          </li>
        ))}
      </ol>

      <p className="mt-5 border-t border-line-200 pt-4 text-[13px] text-muted-200">
        You get {MAX_ANSWERS} tries to master a card before it gets retired.
      </p>
    </div>
  );
}

export default LeitnerScalePreview;
