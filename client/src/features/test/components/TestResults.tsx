import { useEffect, useId, useRef, type ReactNode } from "react";
import { FiArrowDown, FiArrowUp } from "react-icons/fi";
import ButtonLink from "../../../components/ui/ButtonLink";
import { buttonClass, smallButton } from "../../../components/ui/buttonStyles";
import ScoreDonut from "../../../components/ui/ScoreDonut";
import { GRADE_OPTIONS, gradeOption } from "../../study/grades";
import { formatDuration } from "../../study/formatDuration";
import type { Flashcard, FlashcardSet, SubjectRef } from "../../study/types";
import type { TestResponse, TestResults as Results } from "../testSession";
import type { SaveState } from "../hooks/useSaveTest";
import ScoringInfo from "./ScoringInfo";

interface TestResultsProps {
  header: ReactNode;
  results: Results;
  saving: SaveState;
  // Tries to save the test again; resolves to whether it worked.
  onRetrySave: () => Promise<boolean>;
  cardsById: Map<string, Flashcard>;
  timerSeconds: number;
  subject: SubjectRef;
  set: FlashcardSet;
  onRetake: () => void;
}

const panel = "rounded-[20px] border border-line-200 bg-surface-100 p-5 sm:p-6";

// The end of a test: the score (and how it compares with the last attempt),
// the other headline numbers, how the grades split, every question to
// review (grouped into "needs work" and "strong"), and what to do next. From
// lg up the top is two columns, like the study summary.
function TestResults({
  header,
  results,
  saving,
  onRetrySave,
  cardsById,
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
  // Shared by every review question in both groups, so only one answer is
  // open at a time (see ReviewGroup).
  const reviewName = useId();
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  // The Try again button disappears once it works, so focus moves back to
  // the heading.
  async function retrySave() {
    if (await onRetrySave()) headingRef.current?.focus();
  }

  // Times are time on the clock: reading answers and grading don't count.
  const stats = [
    { label: "Average Grade", value: results.average.toFixed(1), unit: "/ 4" },
    {
      label: "Expired",
      value: String(results.expired),
      unit: results.expired === 1 ? "question" : "questions",
    },
    {
      label: "Time on the Clock",
      value: formatDuration(results.clockMs),
      unit: "",
    },
    {
      label: "Avg. Time Per Question",
      value: formatDuration(results.averageClockMs),
      unit: "",
    },
  ];

  return (
    <div className="mt-4 grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-x-8">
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
          {timerSeconds}s each.{" "}
          <span aria-live="polite">
            {saving.status === "saved"
              ? "Your results have been saved."
              : saving.status === "saving"
                ? "Saving your results…"
                : ""}
          </span>
        </p>
        {saving.error !== null && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-edge bg-red-tint p-4">
            <div role="alert" className="text-[15px] text-red-0">
              <p className="font-semibold">Your test wasn&apos;t saved.</p>
              <p className="mt-0.5 text-[14px]">{saving.error}</p>
            </div>
            <button
              type="button"
              onClick={retrySave}
              aria-disabled={saving.status === "saving" || undefined}
              className={smallButton}
            >
              {saving.status === "saving" ? "Trying again…" : "Try again"}
            </button>
          </div>
        )}
        <div className="mt-6 grid gap-5 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center sm:gap-6">
          <div className="flex flex-col items-center text-center">
            {/* The label and the ⓘ are centered as one group. The button's
                circle is wider than its icon; -mr-[7px] cancels the empty
                space on its right, so the group is centered on what shows. */}
            <div className="flex items-center gap-0.5">
              <p className="text-[13px] text-muted-200">Test Score</p>
              <ScoringInfo className="-mr-[7px]" />
            </div>
            <div className="mt-1">
              <ScoreDonut score={results.score} size="lg" />
            </div>
            {saving.status === "saved" && (
              <ScoreChange change={saving.change} />
            )}
          </div>

          <dl className="grid grid-cols-2 gap-3">
            {stats.map((s) => (
              <div
                key={s.label}
                className="rounded-xl border border-line-200 bg-surface-200 p-4"
              >
                <dt className="text-[13px] text-muted-200">{s.label}</dt>
                <dd className="font-display text-2xl font-bold text-light-0 sm:text-3xl">
                  {s.value}{" "}
                  <span className="text-base font-semibold text-muted-100">
                    {s.unit}
                  </span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <GradeCounts
        results={results}
        className="lg:col-start-2 lg:row-start-2"
      />

      <ReviewGroup
        title="Needs Review"
        grades="1 or 2"
        responses={results.needsWork}
        cardsById={cardsById}
        name={reviewName}
      />
      <ReviewGroup
        title="Strengths"
        grades="3 or 4"
        responses={results.strong}
        cardsById={cardsById}
        name={reviewName}
      />

      <div className="mt-2 flex flex-wrap gap-3 lg:col-span-2">
        <button
          type="button"
          onClick={onRetake}
          aria-disabled={saving.status === "saving" || undefined}
          className={buttonClass(
            "primary",
            "aria-disabled:cursor-default aria-disabled:opacity-40",
          )}
        >
          Retake test
        </button>
        <ButtonLink
          to={`/study/${subject.slug}/${set.slug}`}
          variant="secondary"
        >
          Study this set
        </ButtonLink>
        <ButtonLink to={`/test/${subject.slug}`} variant="secondary">
          Choose another set
        </ButtonLink>
      </div>
    </div>
  );
}

// The score against the last attempt at this set: "+12 points" in green,
// "−8 points" in red, with an arrow so the direction isn't color alone.
function ScoreChange({ change }: { change: number | null }) {
  const line = "mt-2 text-[13px] text-muted-200";
  if (change === null) return <p className={line}>First attempt</p>;

  if (change === 0) return <p className={line}>Same as last attempt</p>;

  const up = change > 0;
  const Arrow = up ? FiArrowUp : FiArrowDown;
  const points = Math.abs(change) === 1 ? "point" : "points";
  return (
    <p className="mt-2">
      <span
        className={`inline-flex items-center gap-1 font-display text-[15px] font-semibold ${up ? "text-green-0" : "text-red-0"}`}
      >
        <Arrow aria-hidden="true" />
        {up ? "+" : "−"}
        {Math.abs(change)} {points}
      </span>
      <span className="block text-[13px] text-muted-200">vs. last attempt</span>
    </p>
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
                <span className="flex gap-2.5 text-light-200 ">
                  <span className={`font-display font-bold ${g.numberClass}`}>
                    {g.value}
                  </span>{" "}
                  {g.label}
                </span>
                <span className="font-mono text-muted-100">
                  {count} {count === 1 ? "question " : "questions"}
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
// with no extra state or ARIA to manage. Every <details> gets the same
// `name`, which makes them an exclusive group: the browser closes the open
// one when another opens. The question row lightens on hover to show it
// can be clicked.
function ReviewGroup({
  title,
  grades,
  responses,
  cardsById,
  name,
}: {
  title: string;
  // Which grades the group holds, as words: "1 or 2".
  grades: string;
  responses: TestResponse[];
  cardsById: Map<string, Flashcard>;
  name: string;
}) {
  const headingId = useId();

  if (responses.length === 0) return null;

  return (
    <section aria-labelledby={headingId} className={`${panel} lg:col-span-2`}>
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
        <div>
          <h2
            id={headingId}
            className="font-display text-lg font-semibold text-light-0"
          >
            {title}
          </h2>
          <p className="mt-0.5 text-[13px] text-muted-200">
            <strong>
              {responses.length}{" "}
              {responses.length === 1 ? "question" : "questions"}
            </strong>{" "}
            (graded {grades})
          </p>
        </div>
        {responses.length > 0 && (
          <p className="text-[13px] text-muted-200">
            Select a question to see its answer.
          </p>
        )}
      </div>

      <ul className="mt-4 flex flex-col gap-2">
        {responses.map((r) => {
          const card = cardsById.get(r.cardId);
          if (!card) return null;
          const g = gradeOption(r.grade);
          return (
            <li key={r.cardId}>
              <details
                name={name}
                className="group rounded-xl border border-line-200 bg-surface-200"
              >
                <summary className="flex cursor-pointer list-none items-center gap-3 rounded-xl p-4 hover:bg-surface-300 group-open:rounded-b-none motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-0 [&::-webkit-details-marker]:hidden">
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
                  {r.expired && (
                    <span className="flex-none rounded-full border border-red-edge bg-red-tint px-2.5 py-0.5 font-mono text-[12px] text-red-0">
                      Expired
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
    </section>
  );
}

export default TestResults;
