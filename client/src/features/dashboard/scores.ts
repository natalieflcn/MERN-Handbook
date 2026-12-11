import type { MockSubject as Subject } from "../study/data/mockStudyData";
import type { StudySessionRecord } from "../study/data/studyHistory";
import type { TestSessionRecord } from "../test/data/testHistory";
import { testScore } from "../test/testSession";

// The dashboard's score calculations: plain functions over the content and
// the student's history (both newest first, as getTestHistory and
// getStudyHistory return them). Scores are whole percents (see testScore).
// A set's score is its latest attempt, so improving on a set shows straight
// away; older attempts stay in its Test History.

// Sets scoring below this are listed under Needs Review: the two red score
// bands (see scoreTone).
export const NEEDS_REVIEW_BELOW = 60;

export interface SetScore {
  subjectId: string;
  subjectName: string;
  setId: string;
  name: string;
  // The latest attempt's score; null for a set that has never been tested.
  score: number | null;
  attempts: number;
  // Cards graded 4 (and not expired) on the latest attempt; 0 if untested.
  mastered: number;
  // Epoch milliseconds; null if never tested or never studied.
  lastTestedAt: number | null;
  lastStudiedAt: number | null;
}

// A set that has been tested, so its score and test time are numbers.
export type TestedSet = SetScore & { score: number; lastTestedAt: number };

export interface SubjectScore {
  subjectId: string;
  name: string;
  // The mean of its tested sets' scores, rounded.
  score: number;
  // Every set in the subject, in content order, tested or not.
  sets: SetScore[];
  // Its highest and lowest scoring tested sets. `weakest` is null when only
  // one set has been tested, since it would repeat `best`.
  best: TestedSet;
  weakest: TestedSet | null;
  // The latest across its sets; lastStudiedAt is null if none was studied.
  lastTestedAt: number;
  lastStudiedAt: number | null;
}

const mean = (scores: number[]) =>
  Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);

const isTested = (s: SetScore): s is TestedSet => s.score !== null;

// The latest of some times, or null if there are none.
const latest = (times: (number | null)[]) => {
  const known = times.filter((t): t is number => t !== null);
  return known.length > 0 ? Math.max(...known) : null;
};

// The highest and lowest by score; on a tie, the first in the list.
function extremes<T extends { score: number }>(items: T[]) {
  let best = items[0];
  let weakest = items[0];
  for (const item of items) {
    if (item.score > best.score) best = item;
    if (item.score < weakest.score) weakest = item;
  }
  return { best, weakest: items.length > 1 ? weakest : null };
}

// One entry per subject with at least one tested set, in content order.
// Subjects with no tests are left out.
export function getSubjectScores(
  subjects: readonly Subject[],
  tests: readonly TestSessionRecord[],
  studySessions: readonly StudySessionRecord[],
): SubjectScore[] {
  return subjects.flatMap((subject) => {
    const sets = subject.sets.map((set): SetScore => {
      const setTests = tests.filter((t) => t.setId === set.id);
      const latestTest = setTests.length > 0 ? setTests[0] : null;
      const latestStudy = studySessions.find((s) => s.setId === set.id);
      return {
        subjectId: subject.id,
        subjectName: subject.name,
        setId: set.id,
        name: set.name,
        score: latestTest ? testScore(latestTest.responses) : null,
        attempts: setTests.length,
        mastered: latestTest
          ? latestTest.responses.filter((r) => r.grade === 4 && !r.expired)
              .length
          : 0,
        lastTestedAt: latestTest?.endedAt ?? null,
        lastStudiedAt: latestStudy?.endedAt ?? null,
      };
    });
    const tested = sets.filter(isTested);
    if (tested.length === 0) return [];

    return [
      {
        subjectId: subject.id,
        name: subject.name,
        score: mean(tested.map((s) => s.score)),
        sets,
        ...extremes(tested),
        lastTestedAt: Math.max(...tested.map((s) => s.lastTestedAt)),
        lastStudiedAt: latest(sets.map((s) => s.lastStudiedAt)),
      },
    ];
  });
}

export interface Overview {
  // The mean of every tested set's score: each set counts once, however
  // many sets its subject has. Null before the first test.
  average: number | null;
  testsTaken: number;
  // Every answer ever graded in a test, retakes included.
  questionsAnswered: number;
  // Cards whose latest test grade is 4, each counted once.
  questionsMastered: number;
  // Highest and lowest scoring subjects. `weakest` is null with fewer than
  // two subjects, and both are null with none.
  strongest: SubjectScore | null;
  weakest: SubjectScore | null;
}

// The summary tiles at the top of the dashboard.
export function getOverview(
  subjectScores: readonly SubjectScore[],
  tests: readonly TestSessionRecord[],
): Overview {
  const testedSets = getTestedSets(subjectScores);
  const { best, weakest } = extremes([...subjectScores]);
  return {
    average:
      testedSets.length > 0 ? mean(testedSets.map((s) => s.score)) : null,
    testsTaken: tests.length,
    questionsAnswered: tests.reduce((n, t) => n + t.responses.length, 0),
    questionsMastered: testedSets.reduce((n, s) => n + s.mastered, 0),
    strongest: best ?? null,
    weakest,
  };
}

// Every tested set, most recently tested first: the dashboard's Test
// History table.
export function getTestedSets(
  subjectScores: readonly SubjectScore[],
): TestedSet[] {
  return subjectScores
    .flatMap((s) => s.sets.filter(isTested))
    .sort((a, b) => b.lastTestedAt - a.lastTestedAt);
}

// Tested sets scoring below NEEDS_REVIEW_BELOW, lowest first.
export function getNeedsReview(
  subjectScores: readonly SubjectScore[],
): TestedSet[] {
  return getTestedSets(subjectScores)
    .filter((s) => s.score < NEEDS_REVIEW_BELOW)
    .sort((a, b) => a.score - b.score);
}

// Sets whose latest test was 100%: every card graded 4, none expired. Most
// recently tested first.
export function getMasteredSets(
  subjectScores: readonly SubjectScore[],
): TestedSet[] {
  return getTestedSets(subjectScores).filter((s) => s.score === 100);
}
