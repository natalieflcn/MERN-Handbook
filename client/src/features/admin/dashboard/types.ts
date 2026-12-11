// The whole platform's numbers, as the admin Dashboard shows them. The
// server works them out (server/models/adminDashboardModel.ts). Scores are
// whole percents, and times are in ms since the epoch.

// These three are only for the wording here: the server has its own copies,
// which decide.

// The most rows a ranked table shows.
export const TOP_ROWS = 10;
// "This week" in the summary: the last 7 days, up to now.
export const ACTIVE_DAYS = 7;
// A set needs this many students' scores before it can count as one
// students struggle with, so one bad test doesn't put a set at the top.
export const MIN_STUDENTS_FOR_STRUGGLING = 3;

// The summary tiles.
export interface PlatformOverview {
  // The average of every student's latest score on every set they've
  // tested. Null before the first test.
  platformAverage: number | null;
  students: number;
  // Students with a test or study session in the last ACTIVE_DAYS days.
  activeStudents: number;
  // Students who joined in the last ACTIVE_DAYS days.
  newStudents: number;
  testsTaken: number;
  studySessions: number;
  // Every answer graded in a test, retakes included.
  questionsAnswered: number;
  // Every card that still exists.
  cardsCreated: number;
}

export interface StudentActivity {
  id: string;
  name: string;
  email: string;
  joinedAt: number;
  testsTaken: number;
  studySessions: number;
  // When their last test or study session ended; null if they've never
  // done either.
  lastActiveAt: number | null;
}

export interface SetActivity {
  setId: string;
  name: string;
  // For the links to the set's and subject's admin pages.
  setSlug: string;
  subjectName: string;
  subjectSlug: string;
  testsTaken: number;
  studySessions: number;
  // How many students have tested this set, and the mean of their latest
  // scores on it; null when no one has.
  studentsTested: number;
  averageScore: number | null;
}

// A set with its average known.
export type ScoredSet = SetActivity & { averageScore: number };

export interface CardMisses {
  cardId: string;
  question: string;
  setName: string;
  setSlug: string;
  subjectName: string;
  subjectSlug: string;
  // Times the card was answered in a test, and how many of those were
  // graded 1 or expired.
  answers: number;
  misses: number;
}

export interface AdminCards {
  id: string;
  name: string;
  email: string;
  joinedAt: number;
  // Cards they've added that still exist.
  cardsCreated: number;
}

// In the page's order, top to bottom.
export interface AdminDashboard {
  overview: PlatformOverview;
  // When each recent study session and test ended, for the calendars.
  studyTimes: number[];
  testTimes: number[];
  newestStudents: StudentActivity[];
  mostActive: StudentActivity[];
  popularSets: SetActivity[];
  strugglingSets: ScoredSet[];
  mostMissed: CardMisses[];
  // Every admin, most cards first.
  cardsByAdmin: AdminCards[];
}
