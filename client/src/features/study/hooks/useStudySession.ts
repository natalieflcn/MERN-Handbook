import { useMemo, useState } from "react";
import type { Flashcard } from "../types";
import {
  answerAndAdvance,
  getInsights,
  getProgress,
  isFinished,
  startSession,
  type Box,
  type Grade,
  type Session,
} from "../leitner/leitner";

// A fresh session over these cards, with its first card already drawn.
// Restarting doesn't call this again: StudySessionPage remounts the session
// instead, so the state initializer runs again.
function newSession(
  cards: Flashcard[],
  startingBoxes: Partial<Record<string, Box>>,
): Session {
  return startSession(
    cards.map((c) => c.id),
    Math.random,
    startingBoxes,
  );
}

// Runs one Leitner session over a set's cards. All rules live in leitner.ts;
// this hook only keeps the session in React state and looks up card content.
// `startingBoxes` is read once, when the session starts (cards not in it
// start in Box 1). `onFinish` is called once, from the final answer, with
// the session's start and end times.
//
// The random draw happens here, in event handlers, rather than inside a state
// updater: React may call updaters twice in development (Strict Mode), and
// two different random draws would disagree.
export function useStudySession(
  cards: Flashcard[],
  startingBoxes: Partial<Record<string, Box>> = {},
  onFinish?: (startedAt: number, endedAt: number) => void,
) {
  const [session, setSession] = useState<Session>(() =>
    newSession(cards, startingBoxes),
  );

  const cardsById = useMemo(
    () => new Map(cards.map((c) => [c.id, c])),
    [cards],
  );

  const currentCard =
    session.currentCardId === null
      ? null
      : (cardsById.get(session.currentCardId) ?? null);

  const currentProgress =
    session.cards.find((c) => c.cardId === session.currentCardId) ?? null;

  // When the session started and ended, for "time studied" on the summary.
  // The clock starts at mount, so time spent on the first card before
  // answering counts as study time (intended). Clock reads happen only in the initializer and event handlers, never
  // while rendering.
  const [startedAt] = useState(() => Date.now());
  const [endedAt, setEndedAt] = useState<number | null>(null);

  function answer(grade: Grade) {
    const next = answerAndAdvance(session, grade, Math.random);
    setSession(next);
    if (isFinished(next)) {
      const now = Date.now();
      setEndedAt(now);
      onFinish?.(startedAt, now);
    }
  }

  // Cards that used all their answers without being mastered: the natural
  // "review these next" list for the end of the session.
  const retiredCards = session.cards
    .filter((c) => c.status === "retired")
    .map((c) => cardsById.get(c.cardId))
    .filter((c): c is Flashcard => c !== undefined);

  return {
    session,
    currentCard,
    currentProgress,
    progress: getProgress(session),
    insights: getInsights(session),
    // Milliseconds from start to the last answer; null until finished.
    durationMs: endedAt === null ? null : endedAt - startedAt,
    finished: isFinished(session),
    retiredCards,
    answer,
  };
}
