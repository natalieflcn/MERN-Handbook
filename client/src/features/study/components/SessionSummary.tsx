import { useEffect, useId, useRef, type ReactNode } from "react";
import ButtonLink from "../../../components/ui/ButtonLink";
import { buttonClass } from "../../../components/ui/buttonStyles";
import type { Flashcard, Subject } from "../types";
import {
  MAX_ANSWERS,
  type SessionInsights,
  type SessionProgress,
} from "../leitner/leitner";
import type { StudyLocationState } from "../page/Study";
import { GRADE_OPTIONS } from "../grades";

interface SessionSummaryProps {
  // The set title block and the session stats panel, shared with the
  // in-progress view so both look the same.
  header: ReactNode;
  stats: ReactNode;
  progress: SessionProgress;
  insights: SessionInsights;
  durationMs: number | null;
  retiredCards: Flashcard[];
  isGuest: boolean;
  // Where "Back to …" in the footer returns to.
  subject: Pick<Subject, "id" | "name">;
  onRestart: () => void;
}

const panel = "rounded-[20px] border border-line-200 bg-surface-100 p-5 sm:p-6";

// The end of a session, as separate panels. From lg up it's a two-column
// grid:
//   row 1–2: "Session complete" (left) | set title, then session stats (right)
//   row 3:   "Your grades" (left)      | "Session insights" (right)
//   then full width: cards to review, then the footer (sign-up + actions)
// Grid items stretch to their row's height, so the two panels sharing row 3
// are always the same height. Below lg everything stacks, title first.
function SessionSummary({
  header,
  stats,
  progress,
  insights,
  durationMs,
  retiredCards,
  isGuest,
  subject,
  onRestart,
}: SessionSummaryProps) {
  // The study card (and the focused button inside it) just disappeared, so
  // move focus to the heading to tell keyboard and screen reader users where
  // they are.
  const headingRef = useRef<HTMLHeadingElement>(null);
  const headingId = useId();
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  // Mastered and retired totals are already in the stats panel, so this
  // panel breaks the mastered cards down by the try they were mastered on.
  const byTry = [
    {
      label: "Mastered in 1 Try",
      value: progress.masteredOnTry[1],
      color: "text-green-100",
    },
    {
      label: "Mastered in 2 Tries",
      value: progress.masteredOnTry[2],
      color: "text-green-0",
    },
    {
      label: "Mastered in 3 Tries",
      value: progress.masteredOnTry[3],
      color: "text-light-0",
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
          Session Complete
        </h2>
        <p className="mt-2 text-muted-100">
          Every card was either mastered or retired.
        </p>
        <dl className="mt-5 grid grid-cols-3 gap-3">
          {byTry.map((t) => (
            <div
              key={t.label}
              className="rounded-xl border border-line-200 bg-surface-200 p-4"
            >
              <dt className="text-[13px] text-muted-200">{t.label}</dt>
              <dd className={`font-display text-3xl font-bold ${t.color}`}>
                {t.value}{" "}
                <span className="text-base font-semibold text-muted-100">
                  {t.value === 1 ? "card" : "cards"}
                </span>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="lg:col-start-2 lg:row-start-2">{stats}</div>

      <GradeMix progress={progress} className="lg:col-start-1 lg:row-start-3" />
      <Insights
        insights={insights}
        durationMs={durationMs}
        answers={progress.answers}
        className="lg:col-start-2 lg:row-start-3"
      />

      {/* Nothing to review when every card was mastered. */}
      {retiredCards.length > 0 && <ReviewCards cards={retiredCards} />}

      <SummaryFooter
        isGuest={isGuest}
        subject={subject}
        onRestart={onRestart}
      />
    </div>
  );
}

// How the session's answers split across the four grades: a stacked bar,
// then one row per grade with how many times it was given, a line in the
// grade's color, and its share of all answers.
function GradeMix({
  progress,
  className,
}: {
  progress: SessionProgress;
  className: string;
}) {
  const { answers, gradeCounts } = progress;
  const times = (n: number) => (n === 1 ? "once" : `${n} times`);
  // Exact for the bar's widths, so the segments always add up to the full
  // bar; rounded only for the percentages shown as text.
  const exactShare = (n: number) => (answers ? (n / answers) * 100 : 0);
  const share = (n: number) => Math.round(exactShare(n));
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className={`${panel} ${className}`}>
      <div className="flex items-baseline justify-between gap-4">
        <h2
          id={headingId}
          className="font-display text-lg font-semibold text-light-0"
        >
          Report Card
        </h2>
        <p className="font-mono text-[12px] text-muted-200">
          {answers} {answers === 1 ? "answer" : "answers"}
        </p>
      </div>
      <div
        aria-hidden="true"
        className="mt-3 flex h-2.5 overflow-hidden rounded-full bg-surface-300"
      >
        {GRADE_OPTIONS.map((g) => (
          <div
            key={g.value}
            className={g.fillClass}
            style={{ width: `${exactShare(gradeCounts[g.value])}%` }}
          />
        ))}
      </div>
      <ul className="mt-4 flex flex-col gap-3 rounded-xl bg-surface-200 px-5 py-4 text-[14px] text-light-200">
        {GRADE_OPTIONS.map((g) => (
          <li key={g.value} className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className={`size-2.5 flex-none rounded-full ${g.fillClass}`}
            />
            <span>
              {g.outcome}{" "}
              <span className="font-semibold text-light-0">
                {times(gradeCounts[g.value])}
              </span>
            </span>
            {/* The connecting line fills whatever space is left between the
                words and the percentage. */}
            <span
              aria-hidden="true"
              className={`h-px min-w-4 flex-1 opacity-60 ${g.fillClass}`}
            />
            <span className="flex-none text-[13px] text-muted-100 tabular-nums">
              {share(gradeCounts[g.value])}%
              <span className="hidden sm:inline"> of answers</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function formatDuration(ms: number): string {
  const totalSeconds = Math.max(1, Math.round(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m ${seconds}s`;
  return `${seconds}s`;
}

// Extra numbers about how the session went, from this session only. Each
// statistic is a column, separated by a divider; the columns fill the panel's
// height (it matches "Your grades") and center their content. On phones they
// stack, separated by horizontal dividers instead.
function Insights({
  insights,
  durationMs,
  answers,
  className,
}: {
  insights: SessionInsights;
  durationMs: number | null;
  answers: number;
  className: string;
}) {
  const headingId = useId();
  const stats = [
    {
      label: "Time Studied",
      value: durationMs === null ? "—" : formatDuration(durationMs),
      hint: "From the first card to the last",
    },
    {
      label: "Time Per Answer",
      value:
        durationMs === null || answers === 0
          ? "—"
          : formatDuration(durationMs / answers),
      hint: "Average time spent on each card",
    },
    {
      label: "Cards Improved",
      value: String(insights.improved),
      hint: "Last grade higher than the first",
    },
  ];

  return (
    <section
      aria-labelledby={headingId}
      className={`${panel} flex flex-col ${className}`}
    >
      <h2
        id={headingId}
        className="font-display text-lg font-semibold text-light-0"
      >
        Session Insights
      </h2>
      <dl className="mt-4 grid flex-1  divide-y divide-line-200 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {stats.map((s) => (
          <div
            key={s.label}
            className="flex flex-col justify-center py-3 first:pt-0 last:pb-0 sm:px-4 sm:py-0 sm:first:pl-0 sm:last:pr-0"
          >
            <dt className="text-[13px] text-muted-200">{s.label}</dt>
            <dd className="mt-2 font-display text-3xl font-bold text-light-0">
              {s.value}
            </dd>
            <dd className="mt-5 text-[12px] leading-snug text-muted-200">
              {s.hint}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

// How many retired cards to show for review.
const REVIEW_LIMIT = 3;

// Review card columns, by how many cards are shown.
const REVIEW_COLUMNS: Record<number, string> = {
  1: "sm:grid-cols-[calc((100%_-_1rem)/2)] lg:grid-cols-[calc((100%_-_2rem)/3)]",
  2: "sm:grid-cols-[repeat(2,calc((100%_-_1rem)/2))] lg:grid-cols-[repeat(2,calc((100%_-_2rem)/3))]",
  3: "sm:grid-cols-[repeat(2,calc((100%_-_1rem)/2))] lg:grid-cols-[repeat(3,calc((100%_-_2rem)/3))]",
};

// The first few cards that ran out of tries without being mastered, one panel
// each, with the answer under a divider. Each card is a subgrid spanning two
// shared rows (question, answer), so every question row is as tall as the
// longest question: the dividers line up, and the cards end level.
function ReviewCards({ cards }: { cards: Flashcard[] }) {
  const shown = cards.slice(0, REVIEW_LIMIT);
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="mt-4 lg:col-span-2">
      <h2
        id={headingId}
        className="font-display text-2xl font-semibold text-light-0"
      >
        Review These Next
      </h2>
      <p className="mt-1 text-muted-100">
        You used all {MAX_ANSWERS} tries but didn't master
        {cards.length > 1 ? " these" : " this"} card
        {cards.length > 1 ? "s" : ""}.
        {cards.length > REVIEW_LIMIT &&
          ` Showing ${REVIEW_LIMIT} of ${cards.length}.`}
      </p>
      <ul
        className={`mt-4 grid gap-4 sm:justify-evenly ${REVIEW_COLUMNS[shown.length] ?? REVIEW_COLUMNS[REVIEW_LIMIT]}`}
      >
        {shown.map((card) => (
          <li
            key={card.id}
            className="row-span-2 grid grid-rows-subgrid gap-y-0 rounded-[20px] border border-line-200 bg-surface-100 p-5"
          >
            <h3 className="pb-4 font-semibold text-light-0">{card.question}</h3>
            <p className="border-t border-line-200 pt-4 text-[15px] leading-relaxed text-light-200">
              {card.answer}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

// Guests: the sign-up panel (with a shimmer, like the landing page CTA)
// takes three quarters of the width, and the two actions stack in the last
// quarter, centered against it. Signed-in users get just the two actions in
// a row.
function SummaryFooter({
  isGuest,
  subject,
  onRestart,
}: {
  isGuest: boolean;
  subject: Pick<Subject, "id" | "name">;
  onRestart: () => void;
}) {
  // Reopens this set's subject on the Study page, like the back link at the
  // top. With the planned /study/:subjectId URLs this becomes a plain link.
  const backState: StudyLocationState = { subjectId: subject.id };
  const actions = (
    <>
      <button type="button" onClick={onRestart} className={buttonClass()}>
        Study This Set Again
      </button>
      <ButtonLink to="/study" state={backState} variant="secondary">
        Return to {subject.name}
      </ButtonLink>
    </>
  );

  if (!isGuest) {
    return (
      <div className="mt-4 flex flex-wrap gap-3 lg:col-span-2">{actions}</div>
    );
  }

  return (
    <div className="mt-4 grid gap-5 lg:col-span-2 lg:grid-cols-[3fr_1fr] lg:gap-x-8">
      <div className="relative overflow-hidden rounded-[20px] border border-green-edge bg-green-tint p-5 sm:p-6">
        {/* A soft diagonal band of light that sweeps across now and then,
            clipped by overflow-hidden. It only exists when motion is
            allowed, so it never sits still on the panel. */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 hidden w-1/4 bg-linear-to-r from-transparent via-light-0/10 to-transparent motion-safe:block motion-safe:animate-shimmer"
        />
        {/* relative keeps the content painted above the shimmer. */}
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
          <div>
            <p className="font-display text-lg font-semibold text-light-0">
              Want to browse questions and answers from this set?
            </p>
            <p className="mt-1 text-[15px] text-light-200">
              Create a free account to browse our question bank, take timed
              tests, and tailor study sessions to your personal strengths and
              weaknesses.
            </p>
          </div>
          <ButtonLink
            to="/signup"
            className="flex-none self-start sm:self-auto"
          >
            Create an account
          </ButtonLink>
        </div>
      </div>

      <div className="flex flex-col justify-center gap-3">{actions}</div>
    </div>
  );
}

export default SessionSummary;
