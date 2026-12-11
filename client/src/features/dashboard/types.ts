// A student's scores, as the Dashboard shows them. The server works them
// out (server/utils/dashboard.ts). Scores are whole percents, and times are
// in ms since the epoch.

// Sets scoring below this are listed under Needs Review. It's only for the
// wording here: the server has its own copy, which decides.
export const NEEDS_REVIEW_BELOW = 60;

// Enough to name a set and link to it.
export interface SetRef {
  subjectSlug: string;
  setSlug: string;
  name: string;
}

// A set the student has tested.
export interface TestedSet extends SetRef {
  setId: string;
  subjectName: string;
  // From the latest test.
  score: number;
  attempts: number;
  lastTestedAt: number;
  // Null if never studied.
  lastStudiedAt: number | null;
}

// A subject with at least one tested set.
export interface SubjectScore {
  subjectId: string;
  subjectSlug: string;
  name: string;
  // The average of its tested sets.
  score: number;
  best: SetRef;
  // Null if only one set has been tested, since it would repeat `best`.
  weakest: SetRef | null;
  lastTestedAt: number;
  lastStudiedAt: number | null;
}

// The summary tiles.
export interface Overview {
  // Null before the first test.
  average: number | null;
  testsTaken: number;
  questionsAnswered: number;
  questionsMastered: number;
  // Both are null with no tested subjects, and `weakest` with only one.
  strongest: SubjectSummary | null;
  weakest: SubjectSummary | null;
}

export type SubjectSummary = Pick<
  SubjectScore,
  "subjectSlug" | "name" | "score"
>;

// In the page's order, top to bottom.
export interface Dashboard {
  overview: Overview;
  // When each study session and test ended, for the calendars.
  studyTimes: number[];
  testTimes: number[];
  subjects: SubjectScore[];
  needsReview: TestedSet[];
  masteredSets: TestedSet[];
  testedSets: TestedSet[];
}
