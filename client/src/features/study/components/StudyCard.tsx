import { useId } from "react";
import { buttonClass } from "../../../components/ui/buttonStyles";
import type { Flashcard } from "../types";
import { MAX_ANSWERS, type CardProgress, type Grade } from "../leitner/leitner";
import { gradeOption } from "../grades";

interface StudyCardProps {
  card: Flashcard;
  progress: CardProgress;
  revealed: boolean;
  onToggleAnswer: () => void;
  className?: string;
}

// The card itself: question, then the answer once revealed. Grading lives in
// GradePanel, so on large screens the card gets its own column and nothing
// competes with it.
function StudyCard({
  card,
  progress,
  revealed,
  onToggleAnswer,
  className = "",
}: StudyCardProps) {
  // Names the card after its question, and is read after the Reveal button
  // when focus lands there on a new card. The live region below can't
  // announce the question: it mounts with the question already inside.
  const questionId = useId();

  return (
    <article
      aria-labelledby={questionId}
      className={`flex min-h-80 flex-col rounded-[20px] border border-line-200 bg-surface-200 p-6 shadow-[0_30px_60px_rgba(0,0,0,0.45)] sm:p-8 ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 font-mono text-[13px]">
        <span className="text-xs tracking-[0.12em] text-green-0">QUESTION</span>
        <TryHistory grades={progress.grades} />
      </div>

      {/* The text starts at the top of the card; flex-1 keeps the button at
          the bottom. A long answer makes the card taller instead of
          scrolling inside it. */}
      <div aria-live="polite" className="mt-3 mb-6 flex-1">
        <p
          id={questionId}
          className="font-display text-[clamp(1.5rem,3vw,2rem)] leading-tight font-semibold text-light-0"
        >
          {card.question}
        </p>

        {revealed && (
          <div className="mt-8 border-t border-line-300 pt-6">
            <p className="mb-3 font-mono text-xs tracking-[0.12em] text-green-0">
              ANSWER
            </p>
            <p className="text-[17px] leading-relaxed text-light-200">
              {card.answer}
            </p>
          </div>
        )}
      </div>

      <button
        type="button"
        autoFocus
        onClick={onToggleAnswer}
        aria-expanded={revealed}
        aria-describedby={questionId}
        // Green ring on hover and keyboard focus, and kept while the answer is
        // shown, so "Hide Answer" reads as the active state.
        className={buttonClass(
          "reveal",
          `hover:outline-green-0 ${revealed ? "outline-green-0" : "outline-transparent"}`,
        )}
      >
        {revealed ? "Hide Answer" : "Reveal Answer"}
      </button>
    </article>
  );
}

// "Try 2 of 3" plus one small square per try: tries already made show the
// grade given this session in its color, the current try is outlined, and
// tries not yet reached are faint.
function TryHistory({ grades }: { grades: Grade[] }) {
  const current = grades.length + 1;

  return (
    <div className="flex items-center gap-2.5">
      <span className="text-muted-200">
        Try {current} of {MAX_ANSWERS}
      </span>
      <ol aria-label="Grades given to this card" className="flex gap-1">
        {Array.from({ length: MAX_ANSWERS }, (_, i) => {
          const grade = grades[i];
          const option = grade ? gradeOption(grade) : null;
          const isNow = i === grades.length;

          if (option) {
            return (
              <li
                key={i}
                className={`grid size-6 place-items-center rounded-md border text-[12px] font-bold ${option.chipClass}`}
              >
                <span aria-hidden="true">{option.value}</span>
                <span className="sr-only">
                  Try {i + 1}: graded {option.value}, {option.label}
                </span>
              </li>
            );
          }
          return (
            <li
              key={i}
              aria-current={isNow ? "step" : undefined}
              className={`size-6 rounded-md border ${
                isNow ? "border-muted-200 border-dashed" : "border-line-300"
              }`}
            >
              <span className="sr-only">
                Try {i + 1}: {isNow ? "now" : "not yet"}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export default StudyCard;
