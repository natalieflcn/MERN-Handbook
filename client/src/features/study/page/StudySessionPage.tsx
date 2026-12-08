import { useState } from "react";
import { Link, useLoaderData } from "react-router";
import { FiArrowLeft } from "react-icons/fi";
import { useAuth } from "../../auth/useAuth";
import type { FlashcardSet, Subject } from "../types";
import type { SetData } from "./loaders";
import { useStudySession } from "../hooks/useStudySession";
import { startingBoxes } from "../leitner/startingBoxes";
import { getTestHistory } from "../../test/data/testHistory";
import { saveStudySession } from "../data/studyHistory";
import { useGradeShortcuts } from "../hooks/useGradeShortcuts";
import StudyCard from "../components/StudyCard";
import TryHistory from "../components/TryHistory";
import GradePanel from "../components/GradePanel";
import SessionStats from "../components/SessionStats";
import SessionSummary from "../components/SessionSummary";

// /study/:subjectId/:setId/session — a Leitner session over one set. The
// loader has already checked the set exists in that subject. Students' cards
// start from their latest test grades on the set; guests start every card
// fresh, and the session resets when they leave or refresh the page.
function StudySessionPage() {
  const { subject, set } = useLoaderData<SetData>();

  // Counts restarts. It's part of StudySession's key, so "Study This Set
  // Again" remounts the session: the hook, the reveal state and the clock
  // all start over from their initial values, with nothing to reset by hand.
  const [run, setRun] = useState(0);

  return (
    // This page scrolls normally (no data-fit-screen), so nothing inside it
    // needs its own scrollbar.
    <div className="page-container flex flex-col py-6">
      {/* Back to the set's overview, where the session was started. */}
      <Link
        to={`/study/${subject.id}/${set.id}`}
        className="self-start inline-flex items-center gap-2 rounded text-[14px] text-muted-100 hover:text-green-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-0"
      >
        <FiArrowLeft aria-hidden="true" />
        Back to {set.title}
      </Link>

      {/* A new key means a fresh session: when the set changes (going
          straight from one set's session to another's keeps this page
          mounted) and on every restart. */}
      <StudySession
        key={`${set.id}-${run}`}
        subject={subject}
        set={set}
        onRestart={() => setRun((r) => r + 1)}
      />
    </div>
  );
}

// While studying, from lg up: the card fills the left column; the right
// column has the title, then the stats and grade panels. Below lg everything
// stacks: title, card, grading, then stats (order-last), so grading sits
// right under the card. The panel wrapper is display: contents there, so its
// two panels join the outer grid and can be ordered independently. When the
// session ends, SessionSummary takes over with its own layout.
function StudySession({
  subject,
  set,
  onRestart,
}: {
  subject: Subject;
  set: FlashcardSet;
  onRestart: () => void;
}) {
  const { user } = useAuth();
  // Where each card starts, from the student's tests on this set (none for
  // guests). Read once, when the session mounts; a restart remounts it, so
  // a test taken in between counts.
  const [boxes] = useState(() =>
    user === null
      ? {}
      : startingBoxes(getTestHistory().filter((t) => t.setId === set.id)),
  );
  const {
    session,
    currentCard,
    currentProgress,
    progress,
    insights,
    durationMs,
    finished,
    retiredCards,
    answer,
  } = useStudySession(set.cards, boxes, (startedAt, endedAt) => {
    // Students' finished sessions count toward the dashboard's study
    // calendar. Guests have no account to keep them in.
    if (user !== null) {
      saveStudySession({
        subjectId: subject.id,
        setId: set.id,
        startedAt,
        endedAt,
        cardCount: set.cards.length,
      });
    }
  });

  const inProgress = !finished && currentCard && currentProgress;

  // Reveal state for the card on screen, stored with the turn it belongs to,
  // so it resets by itself when the next card comes up. `seen` unlocks
  // grading the first time the answer is shown and stays on if it's hidden.
  const [shownTurn, setShownTurn] = useState<number | null>(null);
  const [seenTurn, setSeenTurn] = useState<number | null>(null);
  const revealed = shownTurn === session.turn;
  const seen = seenTurn === session.turn;

  function toggleAnswer() {
    setShownTurn(revealed ? null : session.turn);
    setSeenTurn(session.turn);
  }

  useGradeShortcuts(Boolean(inProgress) && seen, answer);

  const header = (
    <header>
      <p className="font-mono text-[13px] text-muted-200">
        {subject.name} · Study Session
      </p>
      <h1 className="mt-1 font-display text-[clamp(1.75rem,3vw,2.25rem)] leading-[1.1] font-semibold tracking-[-0.02em] text-light-0">
        {set.title}
      </h1>
    </header>
  );
  const stats = <SessionStats progress={progress} />;

  if (!inProgress) {
    return (
      <SessionSummary
        header={header}
        stats={stats}
        progress={progress}
        insights={insights}
        durationMs={durationMs}
        retiredCards={retiredCards}
        isGuest={user === null}
        subject={subject}
        onRestart={onRestart}
      />
    );
  }

  return (
    <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-8">
      <div className="lg:col-start-2 lg:row-start-1">{header}</div>

      {/* A new key every turn remounts the card, which moves focus to its
          Reveal button (autoFocus). The card stretches to the height of the
          right column; a long answer makes it (and the page) taller. */}
      <StudyCard
        key={session.turn}
        className="lg:col-start-1 lg:row-span-2 lg:row-start-1"
        card={currentCard}
        meta={<TryHistory grades={currentProgress.grades} />}
        revealed={revealed}
        onToggleAnswer={toggleAnswer}
      />

      <div className="contents lg:col-start-2 lg:row-start-2 lg:flex lg:flex-col lg:gap-4">
        <div className="order-last lg:order-0">{stats}</div>
        <GradePanel enabled={seen} onGrade={answer} />
      </div>
    </div>
  );
}

export default StudySessionPage;
