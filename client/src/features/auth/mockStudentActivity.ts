import { getOverview, getSubjectScores } from "../dashboard/scores";
import { SUBJECTS } from "../study/data/mockStudyData";
import type { StudySessionRecord } from "../study/data/studyHistory";
import type { Grade } from "../study/leitner/leitner";
import type { TestSessionRecord } from "../test/data/testHistory";

// Made-up test and study history for the seeded students, until the
// backend stores history per user. Each student's tests are real tests on
// the real mock sets, so their stats come out of the Dashboard's own
// calculations (scores.ts), and the Users list, the profile and the
// admin dashboard's counts agree.

export interface StudentActivity {
  // Newest first, like testHistory.ts.
  tests: TestSessionRecord[];
  studySessions: StudySessionRecord[];
}

// What one seeded student's history is made from.
export interface ActivitySeed {
  joinedDaysAgo: number;
  tests: number;
  studySessions: number;
  // When their newest test or study session ended; null if never active.
  lastActiveDaysAgo: number | null;
  // Roughly the average score their history works out to.
  targetScore: number | null;
}

// What the profile's stat tiles show.
export interface StudentStats {
  lastActiveAt: number | null;
  testsTaken: number;
  questionsAnswered: number;
  questionsMastered: number;
  // Mean of their latest score on each tested set; null before any test.
  average: number | null;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const TIMER_SECONDS = 30;

// Every set, with its subject, in one list.
const SETS = SUBJECTS.flatMap((subject) =>
  subject.sets.map((set) => ({ subject, set })),
);

// A grade's percentage is 0 (expired), 40, 60, 80 or 100. `level` is the
// same scale as a number: 0 = expired, 1–4 = the grade.
function levelFor(score: number): number {
  return score < 40 ? score / 40 : 1 + (score - 40) / 20;
}

// The grade for card `j` at `level`: the cards between two grades are
// spread out evenly, so a level of 2.6 gives 60% threes and 40% twos.
function gradeAt(level: number, j: number): Grade | 0 {
  const clamped = Math.max(0, Math.min(4, level));
  const base = Math.floor(clamped);
  const step = (j * 0.618) % 1;
  return Math.min(4, base + (step < clamped - base ? 1 : 0)) as Grade | 0;
}

// `count` days spread evenly from `newest` back to `oldest` days ago.
function spread(count: number, newest: number, oldest: number): number[] {
  const gap = count > 1 ? (oldest - newest) / (count - 1) : 0;
  return Array.from({ length: count }, (_, k) => newest + k * gap);
}

// `userId` keeps the ids unique; `offset` varies which sets each student
// takes. The newest test (or study session, with no tests) ends
// `lastActiveDaysAgo` days before `now`; the rest spread back to the day
// they joined. Older tests on a set score a little lower, so students
// improve over time.
export function generateActivity(
  userId: string,
  seed: ActivitySeed,
  offset: number,
  now: number,
): StudentActivity {
  if (seed.lastActiveDaysAgo === null) return { tests: [], studySessions: [] };
  const newest = seed.lastActiveDaysAgo;
  const oldest = Math.max(newest, seed.joinedDaysAgo - 0.5);
  const level = levelFor(seed.targetScore ?? 60);

  const tests = spread(seed.tests, newest, oldest).map(
    (daysAgo, k): TestSessionRecord => {
      const { subject, set } = SETS[(offset + k * 2) % SETS.length];
      // The newest test on each set is at `level`; each round before it,
      // a little lower.
      const testLevel = level - 0.3 * Math.floor(k / SETS.length);
      const endedAt = now - daysAgo * DAY_MS;
      return {
        id: `${userId}-test-${k}`,
        subjectId: subject.id,
        setId: set.id,
        timerSeconds: TIMER_SECONDS,
        startedAt: endedAt - set.cards.length * 20_000,
        endedAt,
        responses: set.cards.map((card, j) => {
          const g = gradeAt(testLevel, j + k);
          return {
            cardId: card.id,
            question: card.question,
            answer: card.answer,
            grade: g === 0 ? 1 : g,
            expired: g === 0,
            clockMs: g === 0 ? TIMER_SECONDS * 1000 : 6_000 + (4 - g) * 4_000,
          };
        }),
      };
    },
  );

  // A day after the newest test, so the newest activity is still exactly
  // `lastActiveDaysAgo` (or the newest study session, with no tests).
  const studyNewest = seed.tests > 0 ? Math.min(newest + 1, oldest) : newest;
  const studySessions = spread(seed.studySessions, studyNewest, oldest).map(
    (daysAgo, k): StudySessionRecord => {
      const { subject, set } = SETS[(offset + k * 3 + 1) % SETS.length];
      const endedAt = now - daysAgo * DAY_MS;
      return {
        id: `${userId}-study-${k}`,
        subjectId: subject.id,
        setId: set.id,
        startedAt: endedAt - set.cards.length * 15_000,
        endedAt,
        cardCount: set.cards.length,
      };
    },
  );

  return { tests, studySessions };
}

// The profile's stats, worked out the way the student Dashboard does.
export function getStudentStats(activity: StudentActivity): StudentStats {
  const subjects = getSubjectScores(
    SUBJECTS,
    activity.tests,
    activity.studySessions,
  );
  const overview = getOverview(subjects, activity.tests);
  const times = [
    ...activity.tests.map((t) => t.endedAt),
    ...activity.studySessions.map((s) => s.endedAt),
  ];
  return {
    lastActiveAt: times.length > 0 ? Math.max(...times) : null,
    testsTaken: overview.testsTaken,
    questionsAnswered: overview.questionsAnswered,
    questionsMastered: overview.questionsMastered,
    average: overview.average,
  };
}
