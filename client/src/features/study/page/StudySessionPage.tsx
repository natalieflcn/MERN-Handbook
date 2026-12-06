import { useState } from "react";
import { Link, useParams } from "react-router";
import { FiArrowLeft } from "react-icons/fi";
import { useAuth } from "../../../auth/useAuth";
import type { FlashcardSet, Subject } from "../types";
import { findSet } from "../data/mockStudyData";
import { useStudySession } from "../hooks/useStudySession";
import { useGradeShortcuts } from "../hooks/useGradeShortcuts";
import type { StudyLocationState } from "./Study";
import StudyCard from "../components/StudyCard";
import GradePanel from "../components/GradePanel";
import SessionStats from "../components/SessionStats";
import SessionSummary from "../components/SessionSummary";

// /study/:setId — a Leitner session over one set. Guests start every card
// fresh, and the session resets when they leave or refresh the page.
function StudySessionPage() {
  const { setId = "" } = useParams();
  const found = findSet(setId);
  const backState: StudyLocationState = { subjectId: found?.subject.id };

  return (
    // This page scrolls normally (no data-fit-screen), so nothing inside it
    // needs its own scrollbar.
    <div className="page-container flex flex-col py-6">
      <Link
        to="/study"
        state={backState}
        className="self-start inline-flex items-center gap-2 rounded text-[14px] text-muted-100 hover:text-green-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-0"
      >
        <FiArrowLeft aria-hidden="true" />
        {found ? `Back to ${found.subject.name} sets` : "Back to all sets"}
      </Link>

      {found ? (
        // key: moving between sets (e.g. with the back button) reuses this
        // page, so a new key is needed to start a fresh session.
        <StudySession key={found.set.id} {...found} />
      ) : (
        <div className="mt-8">
          <h1 className="font-display text-3xl font-semibold text-light-0">
            Set not found
          </h1>
          <p className="mt-2 text-muted-100">
            This set doesn't exist or isn't available.
          </p>
        </div>
      )}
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
}: {
  subject: Subject;
  set: FlashcardSet;
}) {
  const { user } = useAuth();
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
    restart,
  } = useStudySession(set.cards);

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

  // A restarted session counts turns from 0 again, so clear these too.
  function handleRestart() {
    setShownTurn(null);
    setSeenTurn(null);
    restart();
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
        onRestart={handleRestart}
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
        progress={currentProgress}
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
