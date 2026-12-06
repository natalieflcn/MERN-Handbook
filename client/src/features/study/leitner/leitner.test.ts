import { describe, expect, it } from "vitest";
import {
  BOX_WEIGHTS,
  MAX_ANSWERS,
  answerAndAdvance,
  createSession,
  drawNextCard,
  getInsights,
  getProgress,
  isFinished,
  recordAnswer,
  startSession,
  type Grade,
  type Session,
} from "./leitner";
import { fixedRandom, seededRandom } from "../../../test/seededRandom";

const ids = (n: number) => Array.from({ length: n }, (_, i) => `c${i + 1}`);

// Puts a specific card on screen, as if it had just been drawn.
const showing = (session: Session, cardId: string): Session => ({
  ...session,
  currentCardId: cardId,
});

// Plays a whole session, choosing each grade with pickGrade.
function playSession(
  cardCount: number,
  rng: () => number,
  pickGrade: (cardId: string, session: Session) => Grade,
) {
  let session = startSession(ids(cardCount), rng);
  const shown: string[] = [];
  let guard = 0;
  while (!isFinished(session)) {
    const id = session.currentCardId;
    if (id === null) throw new Error("no card on screen mid-session");
    shown.push(id);
    session = answerAndAdvance(session, pickGrade(id, session), rng);
    if (++guard > cardCount * MAX_ANSWERS) throw new Error("session ran too long");
  }
  return { session, shown };
}

describe("createSession", () => {
  it("starts every card in Box 1 with no answers (guest)", () => {
    const session = createSession(ids(3));
    expect(session.cards).toEqual([
      { cardId: "c1", box: 1, status: "active", grades: [] },
      { cardId: "c2", box: 1, status: "active", grades: [] },
      { cardId: "c3", box: 1, status: "active", grades: [] },
    ]);
    expect(session.currentCardId).toBeNull();
    expect(session.lastAnsweredId).toBeNull();
    expect(session.turn).toBe(0);
  });

  it("uses starting boxes when given (authenticated users, later)", () => {
    const session = createSession(ids(3), { c2: 3 });
    expect(session.cards.map((c) => c.box)).toEqual([1, 3, 1]);
  });
});

describe("drawNextCard", () => {
  // Weights 3, 2, 1 lie end to end on a line of length 6:
  // c1 covers [0, 3), c2 [3, 5), c3 [5, 6).
  const session = createSession(ids(3), { c2: 2, c3: 3 });

  it.each([
    [0, "c1"],
    [2.99 / 6, "c1"],
    [3 / 6, "c2"],
    [4.99 / 6, "c2"],
    [5 / 6, "c3"],
    [0.999999, "c3"],
  ])("rng %f picks %s", (value, expected) => {
    expect(drawNextCard(session, fixedRandom(value))).toBe(expected);
  });

  it("draws each box at its relative weight (3 : 2 : 1)", () => {
    const rng = seededRandom(42);
    const counts: Record<string, number> = { c1: 0, c2: 0, c3: 0 };
    const draws = 60_000;
    for (let i = 0; i < draws; i++) counts[drawNextCard(session, rng)!]++;
    expect(counts.c1 / draws).toBeCloseTo(3 / 6, 1);
    expect(counts.c2 / draws).toBeCloseTo(2 / 6, 1);
    expect(counts.c3 / draws).toBeCloseTo(1 / 6, 1);
  });

  it("never draws the card just answered while others remain", () => {
    const answered = recordAnswer(showing(createSession(ids(2)), "c1"), 1);
    for (const value of [0, 0.25, 0.5, 0.75, 0.999]) {
      expect(drawNextCard(answered, fixedRandom(value))).toBe("c2");
    }
  });

  it("draws the card just answered when it's the only one left", () => {
    let session = createSession(ids(2));
    session = recordAnswer(showing(session, "c2"), 4); // c2 mastered
    session = recordAnswer(showing(session, "c1"), 1);
    expect(drawNextCard(session, fixedRandom(0.5))).toBe("c1");
  });

  it("skips mastered and retired cards", () => {
    let session = createSession(ids(3));
    session = recordAnswer(showing(session, "c1"), 4);
    for (let i = 0; i < MAX_ANSWERS; i++) {
      session = recordAnswer(showing(session, "c2"), 2);
    }
    expect(drawNextCard(session, fixedRandom(0))).toBe("c3");
  });

  it("returns null when no cards are active", () => {
    const session = recordAnswer(showing(createSession(ids(1)), "c1"), 4);
    expect(drawNextCard(session, fixedRandom(0))).toBeNull();
  });
});

describe("recordAnswer", () => {
  const fresh = showing(createSession(ids(2)), "c1");

  it("masters a card graded 4 and removes it from the draw", () => {
    const next = recordAnswer(fresh, 4);
    expect(next.cards[0]).toMatchObject({ status: "mastered", grades: [4] });
  });

  it.each([1, 2, 3] as const)("moves a card graded %i to that box", (grade) => {
    const next = recordAnswer(fresh, grade);
    expect(next.cards[0]).toMatchObject({
      box: grade,
      status: "active",
      grades: [grade],
    });
  });

  it("retires a card after its third answer without a 4", () => {
    let session = fresh;
    session = recordAnswer(showing(session, "c1"), 1);
    session = recordAnswer(showing(session, "c1"), 3);
    expect(session.cards[0].status).toBe("active");
    session = recordAnswer(showing(session, "c1"), 2);
    expect(session.cards[0]).toMatchObject({
      status: "retired",
      grades: [1, 3, 2],
    });
  });

  it("still masters a card graded 4 on its third try", () => {
    let session = fresh;
    session = recordAnswer(showing(session, "c1"), 1);
    session = recordAnswer(showing(session, "c1"), 1);
    session = recordAnswer(showing(session, "c1"), 4);
    expect(session.cards[0].status).toBe("mastered");
  });

  it("advances the turn, clears the current card and remembers the last one", () => {
    const next = recordAnswer(fresh, 2);
    expect(next.turn).toBe(1);
    expect(next.currentCardId).toBeNull();
    expect(next.lastAnsweredId).toBe("c1");
  });

  it("leaves other cards and the original session untouched", () => {
    const snapshot = structuredClone(fresh);
    const next = recordAnswer(fresh, 2);
    expect(fresh).toEqual(snapshot);
    expect(next.cards[1]).toBe(fresh.cards[1]);
  });

  it("does nothing when no card is on screen", () => {
    const session = createSession(ids(2));
    expect(recordAnswer(session, 1)).toBe(session);
  });
});

describe("startSession and answerAndAdvance", () => {
  it("draws the first card straight away", () => {
    const session = startSession(ids(3), fixedRandom(0));
    expect(session.currentCardId).toBe("c1");
  });

  it("draws the next card after each answer", () => {
    const session = answerAndAdvance(
      startSession(ids(3), fixedRandom(0)),
      2,
      fixedRandom(0),
    );
    expect(session.currentCardId).toBe("c2");
  });

  it("starts finished for an empty set", () => {
    const session = startSession([], fixedRandom(0));
    expect(session.currentCardId).toBeNull();
    expect(isFinished(session)).toBe(true);
  });
});

describe("whole sessions (randomized, seeded)", () => {
  // Many sessions of every set size up to the 25-card limit, with random
  // grades: the rules must hold in all of them.
  const runs = Array.from({ length: 400 }, (_, i) => ({
    seed: i + 1,
    size: (i % 25) + 1,
  }));

  it.each(runs)("seed $seed, $size cards: every rule holds", ({ seed, size }) => {
    const rng = seededRandom(seed);
    const { session, shown } = playSession(
      size,
      rng,
      () => (Math.floor(rng() * 4) + 1) as Grade,
    );

    // Ends with no card on screen and every card mastered or retired.
    expect(session.currentCardId).toBeNull();
    expect(session.cards.every((c) => c.status !== "active")).toBe(true);

    // Every card was shown 1–3 times; retired cards exactly 3, with no 4.
    for (const card of session.cards) {
      expect(card.grades.length).toBeGreaterThanOrEqual(1);
      expect(card.grades.length).toBeLessThanOrEqual(MAX_ANSWERS);
      if (card.status === "retired") {
        expect(card.grades).toHaveLength(MAX_ANSWERS);
        expect(card.grades).not.toContain(4);
      }
      if (card.status === "mastered") {
        expect(card.grades[card.grades.length - 1]).toBe(4);
      }
    }

    // No card twice in a row unless it was the only one left. Replays the
    // session's history to know how many were active at each step.
    const answersSoFar: Record<string, number> = {};
    const doneAt: Record<string, number> = {};
    shown.forEach((id, step) => {
      answersSoFar[id] = (answersSoFar[id] ?? 0) + 1;
      const card = session.cards.find((c) => c.cardId === id)!;
      if (answersSoFar[id] === card.grades.length) doneAt[id] = step;
    });
    shown.forEach((id, step) => {
      if (step === 0) return;
      const activeBefore = session.cards.filter(
        (c) => doneAt[c.cardId] >= step,
      ).length;
      if (shown[step - 1] === id) expect(activeBefore).toBe(1);
    });

    // Turn count matches the answers given.
    expect(session.turn).toBe(shown.length);
  });

  it("is repeatable: the same seed plays the same session", () => {
    const play = () => {
      const rng = seededRandom(7);
      return playSession(10, rng, () => (Math.floor(rng() * 4) + 1) as Grade)
        .shown;
    };
    expect(play()).toEqual(play());
  });
});

describe("getProgress", () => {
  it("counts a fresh session", () => {
    const progress = getProgress(startSession(ids(4), fixedRandom(0)));
    expect(progress).toMatchObject({
      total: 4,
      remaining: 4,
      mastered: 0,
      retired: 0,
      answers: 0,
      gradeCounts: { 1: 0, 2: 0, 3: 0, 4: 0 },
      masteredOnTry: { 1: 0, 2: 0, 3: 0 },
    });
  });

  it("counts mastered and retired cards, answers and grades", () => {
    let session = createSession(ids(3));
    // c1: mastered on the 1st try
    session = recordAnswer(showing(session, "c1"), 4);
    // c2: 1, 3, then mastered on the 3rd try
    session = recordAnswer(showing(session, "c2"), 1);
    session = recordAnswer(showing(session, "c2"), 3);
    session = recordAnswer(showing(session, "c2"), 4);
    // c3: retired with 1, 1, 2
    session = recordAnswer(showing(session, "c3"), 1);
    session = recordAnswer(showing(session, "c3"), 1);
    session = recordAnswer(showing(session, "c3"), 2);

    expect(getProgress(session)).toMatchObject({
      total: 3,
      remaining: 0,
      mastered: 2,
      retired: 1,
      answers: 7,
      gradeCounts: { 1: 3, 2: 1, 3: 1, 4: 2 },
      masteredOnTry: { 1: 1, 2: 0, 3: 1 },
    });
  });

  it("keeps its totals consistent over random sessions", () => {
    for (let seed = 1; seed <= 200; seed++) {
      const rng = seededRandom(seed);
      const { session } = playSession(
        (seed % 25) + 1,
        rng,
        () => (Math.floor(rng() * 4) + 1) as Grade,
      );
      const p = getProgress(session);
      const gradeTotal = Object.values(p.gradeCounts).reduce((a, b) => a + b, 0);
      const byTryTotal = Object.values(p.masteredOnTry).reduce((a, b) => a + b, 0);

      expect(p.mastered + p.retired + p.remaining).toBe(p.total);
      expect(gradeTotal).toBe(p.answers);
      // Every 4 ends a card, so 4s given = cards mastered.
      expect(p.gradeCounts[4]).toBe(p.mastered);
      expect(byTryTotal).toBe(p.mastered);
    }
  });
});

describe("getInsights", () => {
  it("counts cards whose last grade beat their first", () => {
    let session = createSession(ids(4));
    // c1: 1 → 4 improved
    session = recordAnswer(showing(session, "c1"), 1);
    session = recordAnswer(showing(session, "c1"), 4);
    // c2: 2 → 3 → 2 not improved (last equals first)
    session = recordAnswer(showing(session, "c2"), 2);
    session = recordAnswer(showing(session, "c2"), 3);
    session = recordAnswer(showing(session, "c2"), 2);
    // c3: 3 → 1 → 1 worse
    session = recordAnswer(showing(session, "c3"), 3);
    session = recordAnswer(showing(session, "c3"), 1);
    session = recordAnswer(showing(session, "c3"), 1);
    // c4: 4 on the first try: only one grade, so not "improved"
    session = recordAnswer(showing(session, "c4"), 4);

    expect(getInsights(session)).toEqual({ improved: 1 });
  });
});

it("BOX_WEIGHTS match the documented 3 : 2 : 1", () => {
  expect(BOX_WEIGHTS).toEqual({ 1: 3, 2: 2, 3: 1 });
});
