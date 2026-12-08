import { useEffect, useId, useRef, type ReactNode } from "react";
import ButtonLink from "../../../components/ui/ButtonLink";
import { buttonClass } from "../../../components/ui/buttonStyles";
import { GRADE_OPTIONS, gradeOption } from "../../study/grades";
import { formatDuration } from "../../study/formatDuration";
import type { Flashcard, FlashcardSet, Subject } from "../../study/types";
import type { TestResponse, TestResults as Results } from "../testSession";

interface TestResultsProps {
  header: ReactNode;
  results: Results;
  cardsById: Map<string, Flashcard>;
  durationMs: number | null;
  timerSeconds: number;
  subject: Subject;
  set: FlashcardSet;
  onRetake: () => void;
}

const panel = "rounded-[20px] border border-line-200 bg-surface-100 p-5 sm:p-6";

// The end of a test: the headline numbers, how the grades split, every
// question to review (grouped into "needs work" and "strong"), and what to
// do next. From lg up the top is two columns, like the study summary.
function TestResults({
  header,
  results,
  cardsById,
  durationMs,
  timerSeconds,
  subject,
  set,
  onRetake,
}: TestResultsProps) {
  // The question card (and the focused button inside it) just disappeared,
  // so move focus to the heading to tell keyboard and screen reader users
  // where they are.
  const headingRef = useRef<HTMLHeadingElement>(null);
  const headingId = useId();
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const stats = [
    { label: "Average grade", value: results.average.toFixed(1), unit: "/ 4" },
    {
      label: "Time taken",
      value: durationMs === null ? "—" : formatDuration(durationMs),
      unit: "",
    },
    {
      label: "Ran out of time",
      value: String(results.timedOut),
      unit: results.timedOut === 1 ? "question" : "questions",
    },
  ];

  return (
    <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-x-8">
      <div className="lg:col-start-2 lg:row-start-1">{header}</div>

      <section
        aria-labelledby={headingId}
        className={`${panel} lg:col-start-1 lg:row-span-2 lg:row-start-1`}
      >
        <h2
          id={headingId}
          ref={headingRef}
          tabIndex={-1}
          className="font-display text-3xl font-semibold text-light-0 focus:outline-none"
        >
          Test Complete
        </h2>
        <p className="mt-2 text-muted-100">
          {results.total} {results.total === 1 ? "question" : "questions"},{" "}
          {timerSeconds}s each. Your results have been saved.
        </p>
        <dl className="mt-5 grid gap-3 sm:grid-cols-3">
          {stats.map((s) => (
            <div
              key={s.label}
              className="rounded-xl border border-line-200 bg-surface-200 p-4"
            >
              <dt className="text-[13px] text-muted-200">{s.label}</dt>
              <dd className="font-display text-3xl font-bold text-light-0">
                {s.value}{" "}
                <span className="text-base font-semibold text-muted-100">
                  {s.unit}
                </span>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <GradeCounts
        results={results}
        className="lg:col-start-2 lg:row-start-2"
      />

      <ReviewGroup
        title="Needs work"
        hint="Graded 1 or 2"
        responses={results.needsWork}
        cardsById={cardsById}
        empty="Nothing here: every answer was graded 3 or 4."
      />
      <ReviewGroup
        title="Strong"
        hint="Graded 3 or 4"
        responses={results.strong}
        cardsById={cardsById}
        empty="Nothing here yet. Study this set, then test again."
      />

      <div className="mt-2 flex flex-wrap gap-3 lg:col-span-2">
        <button type="button" onClick={onRetake} className={buttonClass()}>
          Retake Test
        </button>
        <ButtonLink to={`/study/${subject.id}/${set.id}`} variant="secondary">
          Study This Set
        </ButtonLink>
        <ButtonLink to={`/test/${subject.id}`} variant="secondary">
          Choose Another Set
        </ButtonLink>
      </div>
    </div>
  );
}

// One row per grade: its wording, how many questions got it, and a bar of
// its share of the test.
function GradeCounts({
  results,
  className,
}: {
  results: Results;
  className: string;
}) {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className={`${panel} ${className}`}>
      <h2
        id={headingId}
        className="font-display text-lg font-semibold text-light-0"
      >
        Your Grades
      </h2>
      <ul className="mt-4 flex flex-col gap-3">
        {GRADE_OPTIONS.map((g) => {
          const count = results.counts[g.value];
          return (
            <li key={g.value}>
              <div className="flex items-baseline justify-between gap-3 text-[14px]">
                <span className="text-light-200">
                  <span className={`font-display font-bold ${g.numberClass}`}>
                    {g.value}
                  </span>{" "}
                  {g.label}
                </span>
                <span className="font-mono text-muted-100">
                  {count} {count === 1 ? "question" : "questions"}
                </span>
              </div>
              <div
                aria-hidden="true"
                className="mt-1.5 h-1.5 rounded-full bg-line-200"
              >
                <div
                  className={`h-1.5 rounded-full ${g.fillClass}`}
                  style={{ width: `${(count / results.total) * 100}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// A list of questions to review. Each one is a native <details>: the
// question and its grade show; the answer opens on click (or Enter/Space),
// with no extra state or ARIA to manage.
function ReviewGroup({
  title,
  hint,
  responses,
  cardsById,
  empty,
}: {
  title: string;
  hint: string;
  responses: TestResponse[];
  cardsById: Map<string, Flashcard>;
  empty: string;
}) {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className={`${panel} lg:col-span-2`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2
          id={headingId}
          className="font-display text-lg font-semibold text-light-0"
        >
          {title}{" "}
          <span className="font-mono text-[13px] font-normal text-muted-200">
            {hint} · {responses.length}
          </span>
        </h2>
        {responses.length > 0 && (
          <p className="text-[13px] text-muted-200">
            Select a question to see its answer.
          </p>
        )}
      </div>

      {responses.length === 0 ? (
        <p className="mt-3 text-[15px] text-muted-100">{empty}</p>
      ) : (
        <ul className="mt-4 flex flex-col gap-2">
          {responses.map((r) => {
            const card = cardsById.get(r.cardId);
            if (!card) return null;
            const g = gradeOption(r.grade);
            return (
              <li key={r.cardId}>
                <details className="group rounded-xl border border-line-200 bg-surface-200">
                  <summary className="flex cursor-pointer list-none items-center gap-3 rounded-xl p-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-0 [&::-webkit-details-marker]:hidden">
                    <span
                      className={`grid size-7 flex-none place-items-center rounded-md border text-[13px] font-bold ${g.chipClass}`}
                    >
                      <span aria-hidden="true">{g.value}</span>
                      <span className="sr-only">
                        Graded {g.value}, {g.label}:
                      </span>
                    </span>
                    <span className="min-w-0 flex-1 font-semibold text-light-0">
                      {card.question}
                    </span>
                    {r.timedOut && (
                      <span className="flex-none rounded-full border border-red-edge bg-red-tint px-2.5 py-0.5 font-mono text-[12px] text-red-0">
                        Time ran out
                      </span>
                    )}
                  </summary>
                  <div className="border-t border-line-300 px-4 py-4 sm:pl-14">
                    <p className="font-mono text-[12px] tracking-[0.12em] text-green-0">
                      ANSWER
                    </p>
                    <p className="mt-2 text-[15px] text-light-200">
                      {card.answer}
                    </p>
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export default TestResults;
