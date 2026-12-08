import type { Grade } from "../../study/leitner/leitner";
import { SUBJECTS } from "../../study/data/mockStudyData";

// Finished tests, in memory until the backend exists (Phase 6+). New results
// are lost on refresh, like the rest of the mock data. The shapes mirror the
// planned TestSession and TestResponse tables; the dashboard will read them.

export interface TestResponseRecord {
  cardId: string;
  // Copies of the card's text at the time of the test, so history still
  // reads correctly if the card is edited or deleted later.
  question: string;
  answer: string;
  grade: Grade;
  expired: boolean;
  // Time on the clock (see TestResponse in testSession.ts).
  clockMs: number;
}

export interface TestSessionRecord {
  id: string;
  subjectId: string;
  setId: string;
  timerSeconds: number;
  // Epoch milliseconds.
  startedAt: number;
  endedAt: number;
  responses: TestResponseRecord[];
}

const DAY_MS = 24 * 60 * 60 * 1000;

// A past test built from the real mock content, so history isn't empty.
// `grades` repeats if the set has more cards; 0 stands for an expired
// question. Unsure answers took longer to reveal, so the clock times vary.
function seed(
  subjectIndex: number,
  setIndex: number,
  grades: (Grade | 0)[],
  daysAgo: number,
): TestSessionRecord {
  const subject = SUBJECTS[subjectIndex];
  const set = subject.sets[setIndex];
  const timerSeconds = 30;
  const endedAt = Date.now() - daysAgo * DAY_MS;
  return {
    id: `seed-${subject.id}-${set.id}-${daysAgo}`,
    subjectId: subject.id,
    setId: set.id,
    timerSeconds,
    startedAt: endedAt - set.cards.length * 20_000,
    endedAt,
    responses: set.cards.map((card, i) => {
      const g = grades[i % grades.length];
      return {
        cardId: card.id,
        question: card.question,
        answer: card.answer,
        grade: g === 0 ? 1 : g,
        expired: g === 0,
        clockMs: g === 0 ? timerSeconds * 1000 : 6_000 + (4 - g) * 4_000,
      };
    }),
  };
}

// Newest first. The first set has twelve attempts, mostly improving over
// time, so its track record has something to show and its test history
// table has a second page. For the dashboard: Event Loop is mastered (its
// latest attempt is 100%), Rendering and Joins score under 60% (Needs
// Review), and days 1 to 3 make a test streak. Closures stays untested.
let history: TestSessionRecord[] = [
  seed(1, 0, [3, 4, 4, 2], 1),
  seed(2, 0, [4], 2),
  seed(0, 0, [4, 3, 2, 4, 1], 3),
  seed(1, 1, [3, 1, 2, 1], 5),
  seed(3, 0, [1, 0, 2, 1], 6),
  seed(0, 0, [3, 2, 3, 0, 2], 8),
  seed(2, 0, [3, 4, 4, 2], 12),
  seed(0, 0, [2, 0, 1, 3, 0], 15),
  seed(0, 0, [2, 1, 2, 0, 3], 19),
  seed(0, 0, [1, 2, 0, 2, 1], 22),
  seed(0, 0, [2, 2, 1, 1, 0], 26),
  seed(0, 0, [1, 0, 2, 1, 0], 29),
  seed(0, 0, [0, 1, 1, 2, 0], 33),
  seed(0, 0, [1, 1, 0, 0, 2], 36),
  seed(0, 0, [0, 0, 1, 1, 0], 40),
  seed(0, 0, [1, 0, 0, 1, 0], 43),
  seed(0, 0, [0, 0, 0, 1, 0], 47),
];

export function getTestHistory(): readonly TestSessionRecord[] {
  return history;
}

export function saveTestSession(
  record: Omit<TestSessionRecord, "id">,
): TestSessionRecord {
  const saved = { ...record, id: crypto.randomUUID() };
  history = [saved, ...history];
  return saved;
}
