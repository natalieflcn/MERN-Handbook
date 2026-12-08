import { useState, type ReactNode } from "react";
import { Link, useLoaderData } from "react-router";
import { FiArrowLeft } from "react-icons/fi";
import type { Flashcard, FlashcardSet, Subject } from "../../study/types";
import type { Grade } from "../../study/leitner/leitner";
import StudyCard from "../../study/components/StudyCard";
import GradePanel from "../../study/components/GradePanel";
import { useGradeShortcuts } from "../../study/hooks/useGradeShortcuts";
import type { TestSessionData } from "../loaders";
import { useTestSession } from "../hooks/useTestSession";
import { useQuestionTimer } from "../hooks/useQuestionTimer";
import { saveTestSession } from "../data/testHistory";
import QuestionTimer from "../components/QuestionTimer";
import TestResults from "../components/TestResults";

// /test/:subjectId/:setId/session?timer=N — the test itself, then its
// results. The loader has already checked the set and read the timer.
// Leaving mid-test discards it: only finished tests are saved.
function TestSessionPage() {
  const { subject, set, timerSeconds } = useLoaderData<TestSessionData>();

  // Counts retakes. It's part of TestRun's key, so "Retake Test" remounts
  // the test: a new shuffle, a new clock, nothing to reset by hand.
  const [run, setRun] = useState(0);

  return (
    // Scrolls normally (no data-fit-screen), like the study session.
    <div className="page-container flex flex-col py-6">
      <Link
        to={`/test/${subject.id}/${set.id}`}
        className="self-start inline-flex items-center gap-2 rounded text-[14px] text-muted-100 hover:text-green-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-0"
      >
        <FiArrowLeft aria-hidden="true" />
        Back to test setup
      </Link>

      {/* A new key means a fresh test: a different set or timer (the page
          stays mounted when only the URL changes), or a retake. */}
      <TestRun
        key={`${set.id}-${timerSeconds}-${run}`}
        subject={subject}
        set={set}
        timerSeconds={timerSeconds}
        onRetake={() => setRun((r) => r + 1)}
      />
    </div>
  );
}

// One attempt at the test. From lg up, like a study session: the card fills
// the left column; the right column has the title, then progress and
// grading. Below lg it stacks: title, card, grading, progress.
function TestRun({
  subject,
  set,
  timerSeconds,
  onRetake,
}: {
  subject: Subject;
  set: FlashcardSet;
  timerSeconds: number;
  onRetake: () => void;
}) {
  const test = useTestSession(set.cards, (state, startedAt, endedAt) => {
    saveTestSession({
      subjectId: subject.id,
      setId: set.id,
      timerSeconds,
      startedAt,
      endedAt,
      responses: state.responses.map((r) => {
        const card = set.cards.find((c) => c.id === r.cardId)!;
        return { ...r, question: card.question, answer: card.answer };
      }),
    });
  });

  // Shown (and announced) after a question times out, until the next grade.
  const [notice, setNotice] = useState<string | null>(null);

  const header = (
    <header>
      <p className="font-mono text-[13px] text-muted-200">
        {subject.name} · Test
      </p>
      <h1 className="mt-1 font-display text-[clamp(1.75rem,3vw,2.25rem)] leading-[1.1] font-semibold tracking-[-0.02em] text-light-0">
        {set.title}
      </h1>
    </header>
  );

  if (test.finished && test.results) {
    return (
      <TestResults
        header={header}
        results={test.results}
        cardsById={test.cardsById}
        durationMs={test.durationMs}
        timerSeconds={timerSeconds}
        subject={subject}
        set={set}
        onRetake={onRetake}
      />
    );
  }

  if (!test.currentCard) return null;
  const index = test.index;

  return (
    <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-8">
      <div className="lg:col-start-2 lg:row-start-1">{header}</div>

      {/* Announces a time-out. It lives here, outside the keyed question,
          so it stays mounted: a live region that mounts with its text
          already inside isn't announced. */}
      <p aria-live="polite" className="sr-only">
        {notice}
      </p>

      {/* Keyed by question, so each one mounts fresh: its own timer, hidden
          answer, and focus on its Reveal button. */}
      <TestQuestion
        key={index}
        card={test.currentCard}
        timerSeconds={timerSeconds}
        onGrade={(grade) => {
          setNotice(null);
          test.grade(index, grade);
        }}
        onExpire={() => {
          setNotice(
            `Time ran out on question ${index + 1}, so it was graded 1.`,
          );
          test.expire(index);
        }}
        progress={
          <TestProgress number={index + 1} total={test.total} notice={notice} />
        }
      />
    </div>
  );
}

// The question on screen: card, timer and grading. The timer runs until the
// answer is first revealed, then stops for good (hiding the answer again
// doesn't restart it). Grading unlocks at the same moment.
function TestQuestion({
  card,
  timerSeconds,
  onGrade,
  onExpire,
  progress,
}: {
  card: Flashcard;
  timerSeconds: number;
  onGrade: (grade: Grade) => void;
  onExpire: () => void;
  progress: ReactNode;
}) {
  const [revealed, setRevealed] = useState(false);
  const [seen, setSeen] = useState(false);
  const totalMs = timerSeconds * 1000;
  const msLeft = useQuestionTimer(totalMs, !seen, onExpire);

  useGradeShortcuts(seen, onGrade);

  return (
    <>
      <StudyCard
        className="lg:col-start-1 lg:row-span-2 lg:row-start-1"
        card={card}
        meta={<QuestionTimer msLeft={msLeft} totalMs={totalMs} paused={seen} />}
        revealed={revealed}
        onToggleAnswer={() => {
          setRevealed((r) => !r);
          setSeen(true);
        }}
      />

      <div className="contents lg:col-start-2 lg:row-start-2 lg:flex lg:flex-col lg:gap-4">
        <div className="order-last lg:order-0">{progress}</div>
        <GradePanel enabled={seen} onGrade={onGrade} showEffects={false} />
      </div>
    </>
  );
}

// "Question 3 of 12" with a bar, plus the time-out notice (announced by
// TestRun's live region, not here: this panel remounts with each question).
function TestProgress({
  number,
  total,
  notice,
}: {
  number: number;
  total: number;
  notice: string | null;
}) {
  return (
    <section
      aria-label="Test progress"
      className="rounded-[20px] border border-line-200 bg-surface-100 p-5"
    >
      <p className="font-display text-lg font-semibold text-light-0">
        Question {number} of {total}
      </p>
      <div aria-hidden="true" className="mt-3 h-1.5 rounded-full bg-line-200">
        <div
          className="h-1.5 rounded-full bg-green-100"
          style={{ width: `${((number - 1) / total) * 100}%` }}
        />
      </div>
      <p className="mt-3 min-h-5 text-[14px] text-red-0">{notice}</p>
    </section>
  );
}

export default TestSessionPage;
