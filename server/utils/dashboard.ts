import type { SetScore, TestTotals } from "../models/dashboardModel.ts";

// Works out a student's Dashboard from their score on each set. These are
// the rules from the frontend's scores.ts.

const NEEDS_REVIEW_BELOW = 60;

// A set that has been tested, so its score and date aren't null.
type TestedSet = SetScore & { score: number; lastTestedAt: Date };

interface SubjectScore {
  subjectId: string;
  subjectSlug: string;
  name: string;
  // The average of its tested sets.
  score: number;
  sets: SetScore[];
  best: TestedSet;
  // Null if only one set has been tested, since it would repeat `best`.
  weakest: TestedSet | null;
  lastTestedAt: Date;
  lastStudiedAt: Date | null;
}

export function buildDashboard(sets: SetScore[], totals: TestTotals) {
  const subjects = getSubjectScores(sets);
  const testedSets = sets
    .filter(isTested)
    .sort((a, b) => b.lastTestedAt.getTime() - a.lastTestedAt.getTime());

  return {
    overview: {
      ...totals,
      average: average(testedSets.map((set) => set.score)),
      questionsMastered: testedSets.reduce((sum, set) => sum + set.mastered, 0),
      strongest: getBest(subjects),
      weakest: getWeakest(subjects),
    },
    subjects,
    // Most recently tested first.
    testedSets,
    // Lowest score first.
    needsReview: testedSets
      .filter((set) => set.score < NEEDS_REVIEW_BELOW)
      .sort((a, b) => a.score - b.score),
    masteredSets: testedSets.filter((set) => set.score === 100),
  };
}

// Subjects with at least one tested set.
function getSubjectScores(sets: SetScore[]): SubjectScore[] {
  // Group the sets by subject.
  const bySubject = new Map<string, SetScore[]>();
  for (const set of sets) {
    const group = bySubject.get(set.subjectId) ?? [];
    bySubject.set(set.subjectId, [...group, set]);
  }

  return [...bySubject.values()].flatMap((subjectSets) => {
    const tested = subjectSets.filter(isTested);
    const best = getBest(tested);
    const lastTestedAt = latest(tested.map((set) => set.lastTestedAt));
    if (!best || !lastTestedAt) return []; // none tested

    return [
      {
        subjectId: best.subjectId,
        subjectSlug: best.subjectSlug,
        name: best.subjectName,
        score: average(tested.map((set) => set.score)) ?? 0,
        sets: subjectSets,
        best,
        weakest: getWeakest(tested),
        lastTestedAt,
        lastStudiedAt: latest(subjectSets.map((set) => set.lastStudiedAt)),
      },
    ];
  });
}

// ---- Helpers ----------------------------------------------------------

function isTested(set: SetScore): set is TestedSet {
  return set.score !== null;
}

function average(scores: number[]): number | null {
  if (scores.length === 0) return null;
  return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
}

function latest(dates: (Date | null)[]): Date | null {
  return dates.reduce(
    (newest, date) => (date && (!newest || date > newest) ? date : newest),
    null,
  );
}

// The highest score. If there's a tie, the first one.
function getBest<T extends { score: number }>(items: T[]): T | null {
  if (items.length === 0) return null;
  return items.reduce((best, item) => (item.score > best.score ? item : best));
}

// The lowest score. Null if there's only one, since it's also the best.
function getWeakest<T extends { score: number }>(items: T[]): T | null {
  if (items.length < 2) return null;
  return items.reduce((worst, item) =>
    item.score < worst.score ? item : worst,
  );
}
