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
  timedOut: boolean;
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

// Two past tests built from the real mock content, so history isn't empty.
function seed(
  subjectIndex: number,
  setIndex: number,
  grades: Grade[],
  daysAgo: number,
): TestSessionRecord {
  const subject = SUBJECTS[subjectIndex];
  const set = subject.sets[setIndex];
  const endedAt = Date.now() - daysAgo * 24 * 60 * 60 * 1000;
  return {
    id: `seed-${subject.id}-${set.id}`,
    subjectId: subject.id,
    setId: set.id,
    timerSeconds: 30,
    startedAt: endedAt - set.cards.length * 20_000,
    endedAt,
    responses: set.cards.map((card, i) => ({
      cardId: card.id,
      question: card.question,
      answer: card.answer,
      grade: grades[i % grades.length],
      timedOut: false,
    })),
  };
}

let history: TestSessionRecord[] = [
  seed(0, 0, [4, 3, 2, 4, 1], 3),
  seed(1, 0, [3, 4, 4, 2], 1),
];

// Newest first.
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
