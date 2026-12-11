import { useState, type ReactNode } from "react";
import { Link, useLoaderData } from "react-router";
import { FiArrowLeft } from "react-icons/fi";
import type { Flashcard, FlashcardSet, SubjectRef } from "../../study/types";
import type { Grade } from "../../study/leitner/leitner";
import StudyCard from "../../study/components/StudyCard";
import GradePanel from "../../study/components/GradePanel";
import { useGradeShortcuts } from "../../study/hooks/useGradeShortcuts";
import type { TestSessionData } from "../loaders";
import { useTestSession } from "../hooks/useTestSession";
import { useQuestionTimer } from "../hooks/useQuestionTimer";
import { useLeaveWarning } from "../hooks/useLeaveWarning";
import { getTestHistory, saveTestSession } from "../data/testHistory";
import { latestScore } from "../trackRecord";
import type { TestResponse } from "../testSession";
import QuestionTimer from "../components/QuestionTimer";
import TestResults from "../components/TestResults";

// /test/:subjectSlug/:setSlug/session?timer=N — the test itself, then its
// results. The loader has already checked the set and read the timer.
// Leaving mid-test discards it: only finished tests are saved.
function TestSessionPage() {
  const { subject, set, cards, timerSeconds } =
    useLoaderData<TestSessionData>();

  // Counts retakes. It's part of TestRun's key, so "Retake Test" remounts
  // the test: a new shuffle, a new clock, nothing to reset by hand.
  const [run, setRun] = useState(0);

  return (
    // Scrolls normally (no data-fit-screen), like the study session.
    <div className="page-container flex flex-col py-6">
      <Link
        to={`/test/${subject.slug}/${set.slug}`}
        className="self-start inline-flex items-center gap-2 rounded text-[14px] text-muted-100 hover:text-green-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-0"
      >
        <FiArrowLeft aria-hidden="true" />
        Back to {set.name}
      </Link>

      {/* A new key means a fresh test: a different set or timer (the page
          stays mounted when only the URL changes), or a retake. */}
      <TestRun
        key={`${set.id}-${timerSeconds}-${run}`}
        subject={subject}
        set={set}
        cards={cards}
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
  cards,
  timerSeconds,
  onRetake,
}: {
  subject: SubjectRef;
  set: FlashcardSet;
  cards: Flashcard[];
  timerSeconds: number;
  onRetake: () => void;
}) {
  const test = useTestSession(cards, (state, startedAt, endedAt) => {
    saveTestSession({
      subjectId: subject.slug,
      setId: set.slug,
      timerSeconds,
      startedAt,
      endedAt,
      responses: state.responses.map((r) => {
        const card = cards.find((c) => c.id === r.cardId)!;
        return { ...r, question: card.question, answer: card.answer };
      }),
    });
  });

  // The score of the last attempt before this one, for the results to
  // compare with. Read once, before this attempt is saved; a retake
  // remounts TestRun, so it then reads the attempt just finished.
  const [previousScore] = useState(() =>
    latestScore(getTestHistory(), set.slug),
  );

  // Shown (and announced) after a question expires, until the next grade.
  // The visible copy also fades out on its own, gone after 3 seconds.
  const [notice, setNotice] = useState<string | null>(null);

  // Leaving mid-test throws the attempt away, so the page asks first. Once
  // the results show, the attempt is saved and leaving is safe.
  useLeaveWarning(
    !test.finished,
    "End this session? Your peformance during this test won't be saved.",
  );

  const header = (
    <header>
      <p className="font-mono text-[13px] text-muted-200">
        {subject.name} · Test
      </p>
      <h1 className="mt-1 font-display text-[clamp(1.75rem,3vw,2.25rem)] leading-[1.1] font-semibold tracking-[-0.02em] text-light-0">
        {set.name}
      </h1>
    </header>
  );

  if (test.finished && test.results) {
    return (
      <TestResults
        header={header}
        results={test.results}
        previousScore={previousScore}
        cardsById={test.cardsById}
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

      {/* Announces an expiry. It lives here, outside the keyed question,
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
        onGrade={(grade, clockMs) => {
          setNotice(null);
          test.grade(index, grade, clockMs);
        }}
        onExpire={(clockMs) => {
          setNotice(`Time ran out, so Question ${index + 1} expired.`);
          test.expire(index, clockMs);
        }}
        progress={
          <TestProgress
            total={test.total}
            responses={test.state.responses}
            notice={notice}
          />
        }
      />
    </div>
  );
}

// The question on screen: card, timer and grading. The timer runs until the
// answer is first revealed, then stops for good (hiding the answer again
// doesn't restart it). Grading unlocks at the same moment, and how long the
// timer ran is kept as the question's time on the clock.
function TestQuestion({
  card,
  timerSeconds,
  onGrade,
  onExpire,
  progress,
}: {
  card: Flashcard;
  timerSeconds: number;
  onGrade: (grade: Grade, clockMs: number) => void;
  onExpire: (clockMs: number) => void;
  progress: ReactNode;
}) {
  const totalMs = timerSeconds * 1000;
  const [revealed, setRevealed] = useState(false);
  // Read the clock only in an initializer or an event handler, never while
  // rendering. Mounting starts this question's timer (see useQuestionTimer).
  const [shownAt] = useState(() => Date.now());
  // Null until the answer is first revealed.
  const [clockMs, setClockMs] = useState<number | null>(null);
  const seen = clockMs !== null;
  const msLeft = useQuestionTimer(totalMs, !seen, () => onExpire(totalMs));

  // Grading is only enabled once seen, so clockMs is set by then.
  const grade = (g: Grade) => onGrade(g, clockMs ?? totalMs);
  useGradeShortcuts(seen, grade);

  return (
    <>
      <StudyCard
        className="lg:col-start-1 lg:row-span-2 lg:row-start-1"
        card={card}
        meta={<QuestionTimer msLeft={msLeft} totalMs={totalMs} paused={seen} />}
        revealed={revealed}
        onToggleAnswer={() => {
          setRevealed((r) => !r);
          if (!seen) setClockMs(Math.min(totalMs, Date.now() - shownAt));
        }}
      />

      <div className="contents lg:col-start-2 lg:row-start-2 lg:flex lg:flex-col lg:gap-4">
        <div className="order-last lg:order-0">{progress}</div>
        <GradePanel enabled={seen} onGrade={grade} showEffects={false} />
      </div>
    </>
  );
}

// "Question 3 of 12", a bar with one segment per question (green answered,
// red expired, gray to come, lighter gray for the current one) and the
// answered and expired counts. After an expiry the notice shows at the top
// right and fades out on its own. It's hidden from screen readers, since
// TestRun's live region announces it (this panel remounts with each
// question, so a live region here wouldn't work).
function TestProgress({
  total,
  responses,
  notice,
}: {
  total: number;
  responses: TestResponse[];
  notice: string | null;
}) {
  const expired = responses.filter((r) => r.expired).length;
  const answered = responses.length - expired;
  const questions = (n: number) => (n === 1 ? "question" : "questions");

  return (
    <section
      aria-label="Test progress"
      className="rounded-[20px] border border-line-200 bg-surface-100 p-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="font-display text-lg font-semibold text-light-0">
          Question {responses.length + 1} of {total}
        </p>
        {notice && (
          <p
            aria-hidden="true"
            className="animate-fade-out-late text-[14px] text-red-0"
          >
            {notice}
          </p>
        )}
      </div>

      <div aria-hidden="true" className="mt-3 flex gap-1">
        {Array.from({ length: total }, (_, i) => {
          const r = responses[i];
          const color = r
            ? r.expired
              ? "bg-red-100"
              : "bg-green-100"
            : i === responses.length
              ? "bg-dark-0"
              : "bg-line-200";
          return (
            <div key={i} className={`h-1.5 flex-1 rounded-full ${color}`} />
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap justify-between gap-x-4 gap-y-1 text-[14px]">
        <p className="text-light-200">
          {answered} {questions(answered)} answered
        </p>
        <p className={expired > 0 ? "text-red-0" : "text-muted-200"}>
          {expired} {questions(expired)} expired
        </p>
      </div>
    </section>
  );
}

export default TestSessionPage;
