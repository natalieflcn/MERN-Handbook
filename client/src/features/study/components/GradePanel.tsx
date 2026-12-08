import { useId } from "react";
import type { Grade } from "../leitner/leitner";
import { GRADE_OPTIONS } from "../grades";

interface GradePanelProps {
  // Grading unlocks once the answer has been shown.
  enabled: boolean;
  onGrade: (grade: Grade) => void;
  // The line under each grade saying what it does to the card ("Returns for
  // review soonest"). Leitner only: a test just records the grade.
  showEffects?: boolean;
  className?: string;
}

// The 1–4 self-assessment. From the sm breakpoint up, each grade is a full-
// width row: the number, then its full wording with what it does to the card
// on the line below. On phones the four grades fit in a 2×2 grid with
// one-word labels.
function GradePanel({
  enabled,
  onGrade,
  showEffects = true,
  className = "",
}: GradePanelProps) {
  const headingId = useId();

  return (
    <section
      aria-labelledby={headingId}
      className={`rounded-[20px] border border-line-200 bg-surface-100 p-5 ${className}`}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2
          id={headingId}
          className="font-display text-lg font-semibold text-light-0"
        >
          {enabled
            ? "How well did you know it?"
            : "Reveal the answer to grade yourself"}
        </h2>
        {/* Keyboard shortcuts don't apply to phones, so the hint hides there. */}
        <p className="hidden font-mono text-[12px] text-muted-200 sm:block">
          Keys 1–4
        </p>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-1">
        {GRADE_OPTIONS.map((g) => (
          <button
            key={g.value}
            type="button"
            disabled={!enabled}
            onClick={() => onGrade(g.value)}
            className={`group flex min-h-14 cursor-pointer flex-col items-center justify-center rounded-xl border border-line-300 bg-surface-200 p-2 text-[13px] font-semibold text-light-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-0 disabled:cursor-not-allowed disabled:opacity-40 sm:flex-row sm:justify-start sm:gap-4 sm:min-h-11 sm:px-4 sm:py-2 sm:text-left sm:text-[15px] sm:font-normal enabled:hover:-translate-y-0.5 motion-safe:transition ${g.hoverClass}`}
          >
            {/* Solid badge, matching the landing page's grade preview. No
                aria-label: the button's name is "Grade 1:" plus the label or
                wording visible at this screen size, so it always contains
                what's on screen, for voice control too. The {" "} keep the
                parts apart in that name; flex ignores them in the layout. */}
            <span
              className={`grid size-8 flex-none place-items-center rounded-lg font-display text-lg font-bold text-dark-200 ${g.fillClass}`}
            >
              <span aria-hidden="true">{g.value}</span>
              <span className="sr-only">{`Grade ${g.value}:`}</span>
            </span>{" "}
            {/* Phones: the one-word label. Larger screens: the full wording. */}
            <span className="sm:hidden">{g.label}</span>{" "}
            <span className="hidden min-w-0 flex-1 sm:block">
              <span className="block">{g.description}</span>{" "}
              {/* Muted so the panel stays calm; it takes the badge's color when
                  the grade is hovered or focused (only once grading is enabled). */}
              {showEffects && (
                <span
                  className={`block text-[13px] text-muted-200 motion-safe:transition-colors ${g.effectHoverClass}`}
                >
                  {g.effect}
                </span>
              )}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

export default GradePanel;
