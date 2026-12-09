import type {
  AdminCards,
  AdminDashboardSource,
  CardMisses,
  SetActivity,
  StudentActivity,
} from "./types";

// Made-up numbers for the admin dashboard until the backend counts them.
// The people and content are real (the mock accounts and content, passed
// in as `records`), so names link to their pages; only the activity is
// invented, matched by student name and set title. Anyone or anything
// without made-up numbers (a new signup, a new set) shows no activity.
// Times are relative to `now`, so the tables and calendars stay current.

const DAY_MS = 24 * 60 * 60 * 1000;

// The real rows the numbers are added to.
export interface PlatformRecords {
  students: Pick<StudentActivity, "id" | "name" | "email" | "joinedAt">[];
  sets: Pick<
    SetActivity,
    "setId" | "title" | "setSlug" | "subjectName" | "subjectSlug"
  >[];
  admins: AdminCards[];
}

// Student name → [tests, study sessions, days since last active (null:
// never)]. The Users page's seeded students.
const STUDENT_ACTIVITY = new Map<string, [number, number, number | null]>([
  ["Maya Chen", [0, 3, 0]],
  ["Jordan Patel", [6, 9, 0]],
  ["Sam Okafor", [11, 14, 1]],
  ["Priya Raman", [4, 2, 3]],
  ["Lucas Moreau", [0, 0, null]],
  ["Aisha Bello", [19, 22, 0]],
  ["Diego Alvarez", [7, 5, 6]],
  ["Hana Suzuki", [3, 8, 2]],
  ["Noah Fischer", [14, 10, 1]],
  ["Zara Ahmed", [27, 31, 0]],
  ["Ethan Brooks", [5, 1, 11]],
  ["Leila Haddad", [0, 6, 4]],
  ["Owen Gallagher", [16, 12, 2]],
  ["Mei Lin", [9, 18, 1]],
  ["Tomás Silva", [2, 0, 19]],
  ["Grace Kim", [24, 17, 0]],
  ["Ravi Shankar", [8, 3, 8]],
  ["Chloé Dubois", [12, 9, 5]],
  ["Kwame Mensah", [21, 26, 1]],
  ["Sofia Rossi", [0, 1, 40]],
  ["Ben Carter", [4, 2, 24]],
  ["Yuki Tanaka", [30, 12, 3]],
  ["Amara Nwosu", [10, 15, 6]],
  ["Felix Wagner", [13, 4, 9]],
  ["Isla Murray", [6, 7, 15]],
]);

// Set title → [tests, study sessions, students tested, average score].
// The seeded content's sets.
const SET_ACTIVITY = new Map<string, [number, number, number, number | null]>([
  ["Variables & Scope", [64, 81, 21, 78]],
  ["Closures", [58, 92, 19, 52]],
  ["Promises & Async", [71, 66, 20, 47]],
  ["Hooks", [83, 104, 22, 69]],
  ["Rendering", [40, 52, 15, 58]],
  ["Event Loop", [46, 38, 16, 41]],
  ["Joins", [55, 47, 18, 56]],
]);

// [question, set title, answers, misses]. Cards whose set no longer
// exists (renamed or deleted) are dropped.
const CARD_MISSES: [string, string, number, number][] = [
  [
    "What is the difference between the microtask and macrotask queues?",
    "Event Loop",
    46,
    29,
  ],
  ["What does Promise.allSettled return?", "Promises & Async", 71, 40],
  ["How does a closure keep a variable alive?", "Closures", 58, 30],
  ["What does process.nextTick do?", "Event Loop", 46, 22],
  [
    "What is the difference between a LEFT JOIN and a FULL OUTER JOIN?",
    "Joins",
    55,
    26,
  ],
  ["When does useEffect's cleanup function run?", "Hooks", 83, 37],
  [
    "Why does an async function always return a promise?",
    "Promises & Async",
    71,
    29,
  ],
  ["What causes a component to re-render?", "Rendering", 40, 15],
  ["What is the temporal dead zone?", "Variables & Scope", 64, 22],
  ["What is a self join used for?", "Joins", 55, 18],
  ["Why does useCallback need a dependency array?", "Hooks", 83, 24],
  ["What is lexical scope?", "Closures", 58, 14],
];

// The day `daysAgo` days before `now`'s day, at `hour` local time.
function dayAt(now: number, daysAgo: number, hour: number): number {
  const d = new Date(now);
  return new Date(
    d.getFullYear(),
    d.getMonth(),
    d.getDate() - daysAgo,
    hour,
  ).getTime();
}

// One session time per session on each of the last 182 days: about
// `perDay` a day, fewer at weekends, rising toward today, and varying from
// day to day in a fixed pattern (the same every visit). Each session ends
// at an hour before `now`'s, so today's never land in the future.
function sessionTimes(now: number, perDay: number, salt: number): number[] {
  const times: number[] = [];
  const latestHour = Math.max(new Date(now).getHours() - 1, 0);
  for (let daysAgo = 0; daysAgo < 182; daysAgo++) {
    const weekday = new Date(dayAt(now, daysAgo, 12)).getDay();
    const weekend = weekday === 0 || weekday === 6 ? 0.5 : 1;
    const growth = 1 - daysAgo / 300;
    const wobble = ((daysAgo * 37 + salt) % 11) / 10;
    const count = Math.round(perDay * weekend * growth * wobble);
    for (let i = 0; i < count; i++) {
      times.push(dayAt(now, daysAgo, latestHour));
    }
  }
  return times;
}

export function getMockAdminData(
  now: number,
  records: PlatformRecords,
): AdminDashboardSource {
  const setsByTitle = new Map(records.sets.map((s) => [s.title, s]));
  const cards: CardMisses[] = [];
  CARD_MISSES.forEach(([question, setTitle, answers, misses], i) => {
    const set = setsByTitle.get(setTitle);
    if (!set) return;
    cards.push({
      cardId: `card-${i + 1}`,
      question,
      setTitle,
      setSlug: set.setSlug,
      subjectName: set.subjectName,
      subjectSlug: set.subjectSlug,
      answers,
      misses,
    });
  });

  return {
    students: records.students.map((student) => {
      const [tests, study, active] = STUDENT_ACTIVITY.get(student.name) ?? [
        0,
        0,
        null,
      ];
      return {
        ...student,
        testsTaken: tests,
        studySessions: study,
        lastActiveAt: active === null ? null : now - active * DAY_MS,
      };
    }),
    sets: records.sets.map((set) => {
      const [tests, study, tested, average] = SET_ACTIVITY.get(set.title) ?? [
        0,
        0,
        0,
        null,
      ];
      return {
        ...set,
        testsTaken: tests,
        studySessions: study,
        studentsTested: tested,
        averageScore: average,
      };
    }),
    cards,
    admins: records.admins,
    testTimes: sessionTimes(now, 6, 3),
    studyTimes: sessionTimes(now, 9, 7),
    platformAverage: 68,
    questionsAnswered: 4127,
  };
}
