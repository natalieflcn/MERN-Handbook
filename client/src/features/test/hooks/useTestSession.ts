import { useMemo, useState } from "react";
import type { Flashcard } from "../../study/types";
import type { Grade } from "../../study/leitner/leitner";
import {
  currentCardId,
  currentIndex,
  getResults,
  isTestFinished,
  recordResponse,
  startTest,
  timeOut,
  type TestState,
} from "../testSession";

// Runs one test over a set's cards. The rules live in testSession.ts; this
// hook keeps the test in React state, looks up card content, and reports
// the finished test once.
//
// Retaking a test remounts the component using this hook (see
// TestSessionPage), so the shuffle and the clock start over on their own.
export function useTestSession(
  cards: Flashcard[],
  onFinish: (state: TestState, startedAt: number, endedAt: number) => void,
) {
  const [state, setState] = useState(() =>
    startTest(
      cards.map((c) => c.id),
      Math.random,
    ),
  );
  const [startedAt] = useState(() => Date.now());
  const [endedAt, setEndedAt] = useState<number | null>(null);

  const cardsById = useMemo(
    () => new Map(cards.map((c) => [c.id, c])),
    [cards],
  );

  const index = currentIndex(state);
  const cardId = currentCardId(state);
  const currentCard = cardId === null ? null : (cardsById.get(cardId) ?? null);
  const finished = isTestFinished(state);

  // Both run from event handlers (a click, a key, the timer's timeout), never
  // while rendering, so reading the clock and calling onFinish is safe here.
  // recordResponse ignores a stale `index`, so a timeout that lands just
  // after a grade can't advance a second question.
  function apply(next: TestState) {
    if (next === state) return;
    setState(next);
    if (isTestFinished(next)) {
      const now = Date.now();
      setEndedAt(now);
      onFinish(next, startedAt, now);
    }
  }

  return {
    state,
    index,
    total: state.order.length,
    currentCard,
    finished,
    results: finished ? getResults(state) : null,
    cardsById,
    // Milliseconds from start to the last answer; null until finished.
    durationMs: endedAt === null ? null : endedAt - startedAt,
    grade: (questionIndex: number, grade: Grade) =>
      apply(recordResponse(state, questionIndex, grade)),
    expire: (questionIndex: number) => apply(timeOut(state, questionIndex)),
  };
}
