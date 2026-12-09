import { describe, expect, it } from "vitest";
import {
  ACTIVE_DAYS,
  MIN_STUDENTS_FOR_STRUGGLING,
  TOP_ROWS,
  cardsCreatedBy,
  getCardsByAdmin,
  getMostActiveStudents,
  getMostMissedCards,
  getNewestStudents,
  getPlatformOverview,
  getPopularSets,
  getStrugglingSets,
  missRate,
  totalSessions,
} from "./rankings";
import type {
  AdminCards,
  AdminDashboardSource,
  CardMisses,
  SetActivity,
  StudentActivity,
} from "./types";

// Noon on December 9, 2026, local time.
const NOW = new Date(2026, 11, 9, 12).getTime();
const DAY_MS = 24 * 60 * 60 * 1000;
const daysAgo = (n: number) => NOW - n * DAY_MS;

// Small hand-made rows, so each test states only what it needs.
function student(overrides: Partial<StudentActivity> = {}): StudentActivity {
  return {
    id: "s1",
    name: "Student",
    email: "student@example.com",
    joinedAt: daysAgo(30),
    testsTaken: 0,
    studySessions: 0,
    lastActiveAt: null,
    ...overrides,
  };
}

function set(overrides: Partial<SetActivity> = {}): SetActivity {
  return {
    setId: "set-1",
    title: "Set",
    setSlug: "set",
    subjectName: "Subject",
    subjectSlug: "subject",
    testsTaken: 0,
    studySessions: 0,
    studentsTested: 0,
    averageScore: null,
    ...overrides,
  };
}

function card(overrides: Partial<CardMisses> = {}): CardMisses {
  return {
    cardId: "card-1",
    question: "Question?",
    setTitle: "Set",
    setSlug: "set",
    subjectName: "Subject",
    subjectSlug: "subject",
    answers: 10,
    misses: 5,
    ...overrides,
  };
}

function admin(overrides: Partial<AdminCards> = {}): AdminCards {
  return {
    id: "a1",
    name: "Admin",
    email: "admin@example.com",
    joinedAt: daysAgo(100),
    cardsCreated: 0,
    ...overrides,
  };
}

function source(
  overrides: Partial<AdminDashboardSource> = {},
): AdminDashboardSource {
  return {
    students: [],
    sets: [],
    cards: [],
    admins: [],
    testTimes: [],
    studyTimes: [],
    platformAverage: null,
    questionsAnswered: 0,
    ...overrides,
  };
}

// `count` rows made by `make(i)`, for the 10-row cap.
const many = <T>(count: number, make: (i: number) => T) =>
  Array.from({ length: count }, (_, i) => make(i));

const ids = (rows: { id: string }[]) => rows.map((r) => r.id);
const setIds = (rows: { setId: string }[]) => rows.map((r) => r.setId);
const cardIds = (rows: { cardId: string }[]) => rows.map((r) => r.cardId);

describe("constants", () => {
  it("shows 10 rows, counts the last 7 days and needs 3 students for Struggling Sets", () => {
    expect(TOP_ROWS).toBe(10);
    expect(ACTIVE_DAYS).toBe(7);
    expect(MIN_STUDENTS_FOR_STRUGGLING).toBe(3);
  });
});

describe("getPlatformOverview", () => {
  it("counts students and sums their tests and study sessions and every admin's cards", () => {
    const overview = getPlatformOverview(
      source({
        students: [
          student({ id: "s1", testsTaken: 3, studySessions: 4 }),
          student({ id: "s2", testsTaken: 5, studySessions: 0 }),
          student({ id: "s3" }),
        ],
        admins: [
          admin({ id: "a1", cardsCreated: 12 }),
          admin({ id: "a2", cardsCreated: 0 }),
        ],
        platformAverage: 68,
        questionsAnswered: 4127,
      }),
      NOW,
    );
    expect(overview).toEqual({
      platformAverage: 68,
      students: 3,
      activeStudents: 0,
      newStudents: 0,
      testsTaken: 8,
      studySessions: 4,
      questionsAnswered: 4127,
      cardsCreated: 12,
    });
  });

  it("counts students active in the last 7 days, including exactly 7 days ago", () => {
    const overview = getPlatformOverview(
      source({
        students: [
          student({ id: "now", lastActiveAt: NOW }),
          student({ id: "edge", lastActiveAt: daysAgo(7) }),
          student({ id: "just-out", lastActiveAt: daysAgo(7) - 1 }),
          student({ id: "old", lastActiveAt: daysAgo(30) }),
        ],
      }),
      NOW,
    );
    expect(overview.activeStudents).toBe(2);
  });

  it("doesn't count a student who has never been active as active", () => {
    const overview = getPlatformOverview(
      source({ students: [student({ lastActiveAt: null })] }),
      NOW,
    );
    expect(overview.activeStudents).toBe(0);
  });

  it("counts students who joined in the last 7 days as new", () => {
    const overview = getPlatformOverview(
      source({
        students: [
          student({ id: "today", joinedAt: NOW }),
          student({ id: "edge", joinedAt: daysAgo(7) }),
          student({ id: "just-out", joinedAt: daysAgo(7) - 1 }),
          student({ id: "old", joinedAt: daysAgo(40) }),
        ],
      }),
      NOW,
    );
    expect(overview.newStudents).toBe(2);
  });

  it("gives zeros and no average for an empty platform", () => {
    expect(getPlatformOverview(source(), NOW)).toEqual({
      platformAverage: null,
      students: 0,
      activeStudents: 0,
      newStudents: 0,
      testsTaken: 0,
      studySessions: 0,
      questionsAnswered: 0,
      cardsCreated: 0,
    });
  });
});

describe("totalSessions", () => {
  it("adds tests and study sessions", () => {
    expect(totalSessions({ testsTaken: 3, studySessions: 4 })).toBe(7);
    expect(totalSessions({ testsTaken: 0, studySessions: 0 })).toBe(0);
  });
});

describe("getNewestStudents", () => {
  it("lists the newest students first", () => {
    const students = [
      student({ id: "old", joinedAt: daysAgo(20) }),
      student({ id: "newest", joinedAt: daysAgo(1) }),
      student({ id: "middle", joinedAt: daysAgo(5) }),
    ];
    expect(ids(getNewestStudents(students))).toEqual([
      "newest",
      "middle",
      "old",
    ]);
  });

  it("keeps only the 10 newest", () => {
    const students = many(13, (i) =>
      student({ id: `s${i}`, joinedAt: daysAgo(i) }),
    );
    expect(ids(getNewestStudents(students))).toEqual(many(10, (i) => `s${i}`));
  });

  it("doesn't reorder the list it's given", () => {
    const students = [
      student({ id: "old", joinedAt: daysAgo(20) }),
      student({ id: "new", joinedAt: daysAgo(1) }),
    ];
    getNewestStudents(students);
    expect(ids(students)).toEqual(["old", "new"]);
  });

  it("gives an empty list for no students", () => {
    expect(getNewestStudents([])).toEqual([]);
  });
});

describe("getMostActiveStudents", () => {
  it("ranks students by tests and study sessions together", () => {
    const students = [
      student({ id: "five", testsTaken: 5, studySessions: 0 }),
      student({ id: "nine", testsTaken: 2, studySessions: 7 }),
      student({ id: "seven", testsTaken: 0, studySessions: 7 }),
    ];
    expect(ids(getMostActiveStudents(students))).toEqual([
      "nine",
      "seven",
      "five",
    ]);
  });

  it("breaks a tie by who was active more recently", () => {
    const students = [
      student({ id: "earlier", testsTaken: 4, lastActiveAt: daysAgo(3) }),
      student({ id: "later", studySessions: 4, lastActiveAt: daysAgo(1) }),
    ];
    expect(ids(getMostActiveStudents(students))).toEqual(["later", "earlier"]);
  });

  it("leaves out students with no tests or study sessions", () => {
    const students = [
      student({ id: "idle" }),
      student({ id: "busy", testsTaken: 1, lastActiveAt: NOW }),
    ];
    expect(ids(getMostActiveStudents(students))).toEqual(["busy"]);
  });

  it("keeps only the top 10", () => {
    const students = many(12, (i) =>
      student({ id: `s${i}`, testsTaken: 20 - i, lastActiveAt: NOW }),
    );
    expect(ids(getMostActiveStudents(students))).toEqual(
      many(10, (i) => `s${i}`),
    );
  });

  it("doesn't reorder the list it's given", () => {
    const students = [
      student({ id: "low", testsTaken: 1 }),
      student({ id: "high", testsTaken: 9 }),
    ];
    getMostActiveStudents(students);
    expect(ids(students)).toEqual(["low", "high"]);
  });
});

describe("getPopularSets", () => {
  it("ranks sets by tests and study sessions together", () => {
    const sets = [
      set({ setId: "ten", testsTaken: 10 }),
      set({ setId: "twelve", testsTaken: 4, studySessions: 8 }),
      set({ setId: "eleven", studySessions: 11 }),
    ];
    expect(setIds(getPopularSets(sets))).toEqual(["twelve", "eleven", "ten"]);
  });

  it("leaves out sets no one has practiced", () => {
    const sets = [
      set({ setId: "unused" }),
      set({ setId: "used", testsTaken: 1 }),
    ];
    expect(setIds(getPopularSets(sets))).toEqual(["used"]);
  });

  it("keeps only the top 10", () => {
    const sets = many(11, (i) =>
      set({ setId: `set-${i}`, testsTaken: 50 - i }),
    );
    expect(setIds(getPopularSets(sets))).toEqual(many(10, (i) => `set-${i}`));
  });
});

describe("getStrugglingSets", () => {
  it("lists the lowest average first", () => {
    const sets = [
      set({ setId: "70", averageScore: 70, studentsTested: 5 }),
      set({ setId: "40", averageScore: 40, studentsTested: 5 }),
      set({ setId: "55", averageScore: 55, studentsTested: 5 }),
    ];
    expect(setIds(getStrugglingSets(sets))).toEqual(["40", "55", "70"]);
  });

  it("needs at least 3 students tested: 2 is left out, 3 counts", () => {
    const sets = [
      set({ setId: "two", averageScore: 10, studentsTested: 2 }),
      set({ setId: "three", averageScore: 50, studentsTested: 3 }),
    ];
    expect(setIds(getStrugglingSets(sets))).toEqual(["three"]);
  });

  it("leaves out sets with no average", () => {
    const sets = [
      set({ setId: "none", averageScore: null, studentsTested: 5 }),
      set({ setId: "scored", averageScore: 80, studentsTested: 5 }),
    ];
    expect(setIds(getStrugglingSets(sets))).toEqual(["scored"]);
  });

  it("counts an average of 0 as a real score", () => {
    const sets = [set({ setId: "zero", averageScore: 0, studentsTested: 4 })];
    expect(setIds(getStrugglingSets(sets))).toEqual(["zero"]);
  });

  it("breaks a tie by the set more students tested", () => {
    const sets = [
      set({ setId: "few", averageScore: 50, studentsTested: 4 }),
      set({ setId: "many", averageScore: 50, studentsTested: 12 }),
    ];
    expect(setIds(getStrugglingSets(sets))).toEqual(["many", "few"]);
  });

  it("keeps only the 10 lowest", () => {
    const sets = many(12, (i) =>
      set({ setId: `set-${i}`, averageScore: 20 + i, studentsTested: 5 }),
    );
    expect(setIds(getStrugglingSets(sets))).toEqual(
      many(10, (i) => `set-${i}`),
    );
  });
});

describe("missRate", () => {
  it("is the share of answers that were misses, a whole percent", () => {
    expect(missRate(card({ answers: 46, misses: 29 }))).toBe(63);
    expect(missRate(card({ answers: 3, misses: 1 }))).toBe(33);
    expect(missRate(card({ answers: 8, misses: 1 }))).toBe(13); // 12.5 rounds up
    expect(missRate(card({ answers: 4, misses: 4 }))).toBe(100);
    expect(missRate(card({ answers: 4, misses: 0 }))).toBe(0);
  });

  it("is 0 for a card never answered", () => {
    expect(missRate(card({ answers: 0, misses: 0 }))).toBe(0);
  });
});

describe("getMostMissedCards", () => {
  it("lists the highest miss rate first", () => {
    const cards = [
      card({ cardId: "50", answers: 10, misses: 5 }),
      card({ cardId: "90", answers: 10, misses: 9 }),
      card({ cardId: "20", answers: 10, misses: 2 }),
    ];
    expect(cardIds(getMostMissedCards(cards))).toEqual(["90", "50", "20"]);
  });

  it("breaks a tie by the card answered more often", () => {
    const cards = [
      card({ cardId: "few", answers: 10, misses: 5 }),
      card({ cardId: "many", answers: 40, misses: 20 }),
    ];
    expect(cardIds(getMostMissedCards(cards))).toEqual(["many", "few"]);
  });

  it("compares rounded rates, so 50.4% and 50% tie", () => {
    const cards = [
      card({ cardId: "exact", answers: 250, misses: 125 }),
      card({ cardId: "rounded", answers: 248, misses: 125 }), // 50.4%
    ];
    expect(cardIds(getMostMissedCards(cards))).toEqual(["exact", "rounded"]);
  });

  it("leaves out cards never answered in a test", () => {
    const cards = [
      card({ cardId: "unanswered", answers: 0, misses: 0 }),
      card({ cardId: "answered", answers: 5, misses: 0 }),
    ];
    expect(cardIds(getMostMissedCards(cards))).toEqual(["answered"]);
  });

  it("keeps only the top 10", () => {
    const cards = many(11, (i) =>
      card({ cardId: `card-${i}`, answers: 100, misses: 90 - i }),
    );
    expect(cardIds(getMostMissedCards(cards))).toEqual(
      many(10, (i) => `card-${i}`),
    );
  });
});

describe("cardsCreatedBy", () => {
  const admins = [
    admin({ id: "a1", cardsCreated: 64 }),
    admin({ id: "a2", cardsCreated: 0 }),
  ];

  it("gives the admin's own count", () => {
    expect(cardsCreatedBy(admins, "a1")).toBe(64);
  });

  it("gives 0 for a listed admin with no cards", () => {
    expect(cardsCreatedBy(admins, "a2")).toBe(0);
  });

  it("gives 0 for someone who isn't in the list", () => {
    expect(cardsCreatedBy(admins, "nobody")).toBe(0);
    expect(cardsCreatedBy([], "a1")).toBe(0);
  });
});

describe("getCardsByAdmin", () => {
  it("lists every admin, most cards first, without a 10-row cap", () => {
    const admins = many(12, (i) => admin({ id: `a${i}`, cardsCreated: i }));
    expect(ids(getCardsByAdmin(admins))).toEqual(many(12, (i) => `a${11 - i}`));
  });

  it("keeps admins with no cards", () => {
    const admins = [admin({ id: "none", cardsCreated: 0 })];
    expect(ids(getCardsByAdmin(admins))).toEqual(["none"]);
  });

  it("doesn't reorder the list it's given", () => {
    const admins = [
      admin({ id: "few", cardsCreated: 1 }),
      admin({ id: "most", cardsCreated: 9 }),
    ];
    getCardsByAdmin(admins);
    expect(ids(admins)).toEqual(["few", "most"]);
  });
});
