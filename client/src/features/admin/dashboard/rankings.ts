import type {
  AdminCards,
  AdminDashboardSource,
  CardMisses,
  SetActivity,
  StudentActivity,
} from "./types";

// The admin dashboard's numbers and table rows, worked out from the
// platform's counts (AdminDashboardSource). Plain functions, like the
// student dashboard's scores.ts. With the backend, each becomes an ORDER BY
// ... LIMIT 10 query.

// Most rows a ranked table shows.
export const TOP_ROWS = 10;
// "This week" in the summary: the last 7 days, up to now.
export const ACTIVE_DAYS = 7;
// A set needs this many students' scores before it can count as one
// students struggle with, so one bad test doesn't put a set at the top.
export const MIN_STUDENTS_FOR_STRUGGLING = 3;

const DAY_MS = 24 * 60 * 60 * 1000;

export interface PlatformOverview {
  platformAverage: number | null;
  students: number;
  // Students with a test or study session in the last ACTIVE_DAYS days.
  activeStudents: number;
  // Students who joined in the last ACTIVE_DAYS days.
  newStudents: number;
  testsTaken: number;
  studySessions: number;
  questionsAnswered: number;
  // By every admin, counting cards deleted since.
  cardsCreated: number;
}

export function getPlatformOverview(
  source: AdminDashboardSource,
  now: number,
): PlatformOverview {
  const since = now - ACTIVE_DAYS * DAY_MS;
  const { students, admins } = source;
  return {
    platformAverage: source.platformAverage,
    students: students.length,
    activeStudents: students.filter(
      (s) => s.lastActiveAt !== null && s.lastActiveAt >= since,
    ).length,
    newStudents: students.filter((s) => s.joinedAt >= since).length,
    testsTaken: sum(students.map((s) => s.testsTaken)),
    studySessions: sum(students.map((s) => s.studySessions)),
    questionsAnswered: source.questionsAnswered,
    cardsCreated: sum(admins.map((a) => a.cardsCreated)),
  };
}

function sum(values: number[]): number {
  return values.reduce((total, n) => total + n, 0);
}

// Tests and study sessions together: how "active" a student is and how
// "popular" a set is.
export const totalSessions = (row: {
  testsTaken: number;
  studySessions: number;
}) => row.testsTaken + row.studySessions;

// The 10 students who joined most recently, newest first.
export function getNewestStudents(
  students: StudentActivity[],
): StudentActivity[] {
  return [...students]
    .sort((a, b) => b.joinedAt - a.joinedAt)
    .slice(0, TOP_ROWS);
}

// The 10 students with the most tests and study sessions together. A tie
// goes to whoever was active more recently. Students with no activity
// aren't listed.
export function getMostActiveStudents(
  students: StudentActivity[],
): StudentActivity[] {
  return students
    .filter((s) => totalSessions(s) > 0)
    .sort(
      (a, b) =>
        totalSessions(b) - totalSessions(a) ||
        (b.lastActiveAt ?? 0) - (a.lastActiveAt ?? 0),
    )
    .slice(0, TOP_ROWS);
}

// The 10 sets with the most tests and study sessions together. Sets no one
// has practiced aren't listed.
export function getPopularSets(sets: SetActivity[]): SetActivity[] {
  return sets
    .filter((s) => totalSessions(s) > 0)
    .sort((a, b) => totalSessions(b) - totalSessions(a))
    .slice(0, TOP_ROWS);
}

// A set with its average known: what getStrugglingSets returns.
export type ScoredSet = SetActivity & { averageScore: number };

// The 10 sets with the lowest average score, lowest first, among sets at
// least MIN_STUDENTS_FOR_STRUGGLING students have tested. A tie goes to the
// set more students tested (more of them are struggling).
export function getStrugglingSets(sets: SetActivity[]): ScoredSet[] {
  return sets
    .filter(
      (s): s is ScoredSet =>
        s.averageScore !== null &&
        s.studentsTested >= MIN_STUDENTS_FOR_STRUGGLING,
    )
    .sort(
      (a, b) =>
        a.averageScore - b.averageScore || b.studentsTested - a.studentsTested,
    )
    .slice(0, TOP_ROWS);
}

// The share of a card's test answers that were misses, a whole percent.
export function missRate(card: CardMisses): number {
  return card.answers === 0
    ? 0
    : Math.round((card.misses / card.answers) * 100);
}

// The 10 cards with the highest miss rate. A tie goes to the card answered
// more often. Cards never answered in a test aren't listed.
export function getMostMissedCards(cards: CardMisses[]): CardMisses[] {
  return cards
    .filter((c) => c.answers > 0)
    .sort((a, b) => missRate(b) - missRate(a) || b.answers - a.answers)
    .slice(0, TOP_ROWS);
}

// Every admin, most cards first. Not cut to 10: there are few admins.
export function getCardsByAdmin(admins: AdminCards[]): AdminCards[] {
  return [...admins].sort((a, b) => b.cardsCreated - a.cardsCreated);
}

// How many cards the logged-in admin has created: their row's count, or 0
// if they aren't listed.
export function cardsCreatedBy(admins: AdminCards[], adminId: string): number {
  return admins.find((a) => a.id === adminId)?.cardsCreated ?? 0;
}
