// The rules of a Leitner study session, as plain functions with no React.
// Every function takes a session and returns a new one; nothing is mutated.
// The rules themselves are documented in .claude/contexts/project-overview.md
// (Study Mode).
//
// Randomness is passed in as `rng` (a function returning a number in [0, 1),
// like Math.random) so tests can supply a predictable one.

export type Grade = 1 | 2 | 3 | 4;
export type Box = 1 | 2 | 3;

// Each card can be answered at most this many times, first showing included.
export const MAX_ANSWERS = 3;

// How often a card in each box is drawn, relative to a Box 3 card.
export const BOX_WEIGHTS: Record<Box, number> = { 1: 3, 2: 2, 3: 1 };

// active: still in the draw. mastered: graded 4. retired: hit MAX_ANSWERS
// without a 4.
export type CardStatus = "active" | "mastered" | "retired";

export interface CardProgress {
  cardId: string;
  box: Box;
  status: CardStatus;
  // Every grade given to this card this session, oldest first. Its length is
  // the number of answers so far.
  grades: Grade[];
}

export interface Session {
  // One entry per card, in the set's original order.
  cards: CardProgress[];
  // The card on screen, or null once the session is over.
  currentCardId: string | null;
  // Skipped by the next draw, so a card never shows twice in a row (unless
  // it's the only one left).
  lastAnsweredId: string | null;
  // Total answers given so far. Also useful as a React key, since the same
  // card can come up twice in a row when it's the last one left.
  turn: number;
}

export type RandomFn = () => number;

// A fresh session with no card drawn yet. Cards start in Box 1 unless
// startingBoxes says otherwise (authenticated users, from test scores).
export function createSession(
  cardIds: string[],
  startingBoxes: Partial<Record<string, Box>> = {},
): Session {
  return {
    cards: cardIds.map((cardId) => ({
      cardId,
      box: startingBoxes[cardId] ?? 1,
      status: "active",
      grades: [],
    })),
    currentCardId: null,
    lastAnsweredId: null,
    turn: 0,
  };
}

// Picks the next card: a weighted random draw over the active cards, leaving
// out the one just answered unless it's the only one left. Returns null when
// no active cards remain.
export function drawNextCard(session: Session, rng: RandomFn): string | null {
  const active = session.cards.filter((c) => c.status === "active");
  if (active.length === 0) return null;

  const candidates =
    active.length > 1
      ? active.filter((c) => c.cardId !== session.lastAnsweredId)
      : active;

  const total = candidates.reduce((sum, c) => sum + BOX_WEIGHTS[c.box], 0);

  // Lay the weights end to end on a line from 0 to total, throw a dart at a
  // random point, and take the card whose stretch it lands in. A card with
  // weight 3 has a stretch three times as long, so it's hit three times as
  // often.
  let dart = rng() * total;
  for (const card of candidates) {
    dart -= BOX_WEIGHTS[card.box];
    if (dart < 0) return card.cardId;
  }
  // Only reachable through floating-point rounding when rng() is very
  // close to 1.
  return candidates[candidates.length - 1].cardId;
}

// Records a grade for the card on screen. A 4 masters the card; any other
// grade moves it to that box. The card is retired once it reaches
// MAX_ANSWERS. Leaves currentCardId empty for the next draw.
export function recordAnswer(session: Session, grade: Grade): Session {
  const { currentCardId } = session;
  if (currentCardId === null) return session;

  const cards = session.cards.map((card): CardProgress => {
    if (card.cardId !== currentCardId) return card;

    const grades = [...card.grades, grade];
    if (grade === 4) {
      return { ...card, grades, status: "mastered" };
    }
    return {
      ...card,
      grades,
      box: grade,
      status: grades.length >= MAX_ANSWERS ? "retired" : "active",
    };
  });

  return {
    cards,
    currentCardId: null,
    lastAnsweredId: currentCardId,
    turn: session.turn + 1,
  };
}

// Creates a session and draws its first card.
export function startSession(
  cardIds: string[],
  rng: RandomFn,
  startingBoxes?: Partial<Record<string, Box>>,
): Session {
  const session = createSession(cardIds, startingBoxes);
  return { ...session, currentCardId: drawNextCard(session, rng) };
}

// Grades the card on screen and draws the next one.
export function answerAndAdvance(
  session: Session,
  grade: Grade,
  rng: RandomFn,
): Session {
  const answered = recordAnswer(session, grade);
  return { ...answered, currentCardId: drawNextCard(answered, rng) };
}

export function isFinished(session: Session): boolean {
  return session.cards.every((c) => c.status !== "active");
}

export interface SessionProgress {
  total: number;
  remaining: number;
  mastered: number;
  retired: number;
  // How many active cards sit in each box.
  boxes: Record<Box, number>;
  // Answers given so far.
  answers: number;
  // How many answers were each grade. Adds up to answers.
  gradeCounts: Record<Grade, number>;
  // Mastered cards, by the try they were mastered on (1st, 2nd or 3rd).
  // Adds up to mastered.
  masteredOnTry: Record<1 | 2 | 3, number>;
}

export function getProgress(session: Session): SessionProgress {
  const progress: SessionProgress = {
    total: session.cards.length,
    remaining: 0,
    mastered: 0,
    retired: 0,
    boxes: { 1: 0, 2: 0, 3: 0 },
    answers: session.turn,
    gradeCounts: { 1: 0, 2: 0, 3: 0, 4: 0 },
    masteredOnTry: { 1: 0, 2: 0, 3: 0 },
  };
  for (const card of session.cards) {
    for (const grade of card.grades) progress.gradeCounts[grade]++;
    if (card.status === "mastered") {
      progress.mastered++;
      // A card can only be answered MAX_ANSWERS (3) times, so this is 1–3.
      progress.masteredOnTry[card.grades.length as 1 | 2 | 3]++;
    } else if (card.status === "retired") progress.retired++;
    else {
      progress.remaining++;
      progress.boxes[card.box]++;
    }
  }
  return progress;
}

export interface SessionInsights {
  // Cards whose latest grade is higher than their first one this session.
  improved: number;
}

export function getInsights(session: Session): SessionInsights {
  let improved = 0;
  for (const { grades } of session.cards) {
    if (grades.length > 1 && grades[grades.length - 1] > grades[0]) improved++;
  }
  return { improved };
}
