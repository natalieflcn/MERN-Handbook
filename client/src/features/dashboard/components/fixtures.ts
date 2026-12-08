import type { Overview, SubjectScore, TestedSet } from "../scores";

// Small hand-made dashboard data for the component tests, so each test
// states exactly the case it needs instead of relying on the seeds.

// Dec 5, 2026, 11:19 AM local time.
export const DEC_5 = new Date(2026, 11, 5, 11, 19).getTime();

export function testedSet(overrides: Partial<TestedSet> = {}): TestedSet {
  return {
    subjectId: "javascript",
    subjectName: "JavaScript",
    setId: "js-closures",
    title: "Closures",
    score: 50,
    attempts: 2,
    mastered: 3,
    lastTestedAt: DEC_5,
    lastStudiedAt: DEC_5,
    ...overrides,
  };
}

export function subjectScore(overrides: Partial<SubjectScore> = {}): SubjectScore {
  const best = testedSet({ score: 90, title: "Closures" });
  const weakest = testedSet({ setId: "js-promises", title: "Promises", score: 40 });
  return {
    subjectId: "javascript",
    name: "JavaScript",
    score: 65,
    sets: [best, weakest],
    best,
    weakest,
    lastTestedAt: DEC_5,
    lastStudiedAt: DEC_5,
    ...overrides,
  };
}

export function overview(overrides: Partial<Overview> = {}): Overview {
  return {
    average: 65,
    testsTaken: 4,
    questionsAnswered: 40,
    questionsMastered: 12,
    strongest: subjectScore({ subjectId: "react", name: "React.js" }),
    weakest: subjectScore(),
    ...overrides,
  };
}
