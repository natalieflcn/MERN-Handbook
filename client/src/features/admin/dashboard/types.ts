// What the admin dashboard is built from: one row per student, set, card
// and admin, with platform-wide numbers. The rankings in rankings.ts pick
// each table's rows from these. With the backend, each list becomes an
// aggregate SQL query over users, test sessions and study sessions.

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
  title: string;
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

export interface CardMisses {
  cardId: string;
  question: string;
  setTitle: string;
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
  // Cards they've added, counting ones deleted since.
  cardsCreated: number;
}

// Every count the platform keeps.
export interface AdminDashboardSource {
  students: StudentActivity[];
  sets: SetActivity[];
  cards: CardMisses[];
  admins: AdminCards[];
  // When each test and study session ended, for the calendars.
  testTimes: number[];
  studyTimes: number[];
  // Mean of every student's latest score on every set they've tested.
  platformAverage: number | null;
  // Every answer graded in a test, retakes included.
  questionsAnswered: number;
}
