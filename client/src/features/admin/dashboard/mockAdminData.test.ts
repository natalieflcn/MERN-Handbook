import { describe, expect, it } from "vitest";
import { getMockAdminData, type PlatformRecords } from "./mockAdminData";
import type { AdminCards } from "./types";

// Noon on December 9, 2026, local time.
const NOW = new Date(2026, 11, 9, 12).getTime();
const DAY_MS = 24 * 60 * 60 * 1000;

// Local midnight `days` days before `now`'s day.
const startOfDayBefore = (now: number, days: number) => {
  const d = new Date(now);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - days).getTime();
};

const studentRecord = (id: string, name: string, joinedAt = NOW - DAY_MS) => ({
  id,
  name,
  email: `${id}@example.com`,
  joinedAt,
});

const setRecord = (
  setId: string,
  title: string,
  subjectName = "JavaScript",
  subjectSlug = "javascript",
) => ({ setId, title, setSlug: setId, subjectName, subjectSlug });

const NINA: AdminCards = {
  id: "a1",
  name: "Nina Ortiz",
  email: "nina.ortiz@example.com",
  joinedAt: NOW - 120 * DAY_MS,
  cardsCreated: 64,
};

// A small platform: two seeded students and a new signup, the seed sets
// (with one renamed) and a new set, and one admin.
function records(overrides: Partial<PlatformRecords> = {}): PlatformRecords {
  return {
    students: [
      studentRecord("u1", "Maya Chen"),
      studentRecord("u2", "Jordan Patel"),
      studentRecord("u3", "New Signup"),
      studentRecord("u4", "Lucas Moreau"),
    ],
    sets: [
      setRecord("js-scope", "Variables & Scope"),
      setRecord("js-closures", "Closures"),
      setRecord("js-async", "Promises & Async"),
      setRecord("react-hooks", "Hooks", "React.js", "react"),
      setRecord("react-rendering", "Rendering", "React.js", "react"),
      setRecord("node-event-loop", "Event Loop", "Node.js", "nodejs"),
      setRecord("sql-joins", "Joins", "SQL", "sql"),
      setRecord("set-9", "Brand New Set"),
    ],
    admins: [NINA],
    ...overrides,
  };
}

describe("getMockAdminData", () => {
  it("gives the same data for the same moment and records", () => {
    expect(getMockAdminData(NOW, records())).toEqual(
      getMockAdminData(NOW, records()),
    );
  });

  it("keeps each student's id, name, email and join date from the records", () => {
    const { students } = getMockAdminData(NOW, records());
    expect(students.map((s) => s.id)).toEqual(["u1", "u2", "u3", "u4"]);
    expect(students[1]).toMatchObject(studentRecord("u2", "Jordan Patel"));
  });

  it("adds a seeded student's made-up activity, found by name", () => {
    const { students } = getMockAdminData(NOW, records());
    expect(students[0]).toMatchObject({
      name: "Maya Chen",
      testsTaken: 0,
      studySessions: 3,
      lastActiveAt: NOW,
    });
    expect(students[1]).toMatchObject({
      name: "Jordan Patel",
      testsTaken: 6,
      studySessions: 9,
      lastActiveAt: NOW,
    });
  });

  it("dates last activity relative to now", () => {
    const sam = studentRecord("u5", "Sam Okafor");
    const data = getMockAdminData(NOW, records({ students: [sam] }));
    expect(data.students[0].lastActiveAt).toBe(NOW - DAY_MS);
    const later = getMockAdminData(
      NOW + 5 * DAY_MS,
      records({ students: [sam] }),
    );
    expect(later.students[0].lastActiveAt).toBe(NOW + 4 * DAY_MS);
  });

  it("gives a seeded student who was never active no last activity", () => {
    const { students } = getMockAdminData(NOW, records());
    expect(students[3]).toMatchObject({
      name: "Lucas Moreau",
      testsTaken: 0,
      studySessions: 0,
      lastActiveAt: null,
    });
  });

  it("gives a student without made-up numbers no activity", () => {
    const { students } = getMockAdminData(NOW, records());
    expect(students[2]).toMatchObject({
      name: "New Signup",
      testsTaken: 0,
      studySessions: 0,
      lastActiveAt: null,
    });
  });

  it("matches student names exactly, so a renamed student loses their activity", () => {
    const { students } = getMockAdminData(
      NOW,
      records({ students: [studentRecord("u1", "maya chen")] }),
    );
    expect(students[0]).toMatchObject({ testsTaken: 0, lastActiveAt: null });
  });

  it("adds a seed set's made-up activity, found by title, keeping its slugs and subject", () => {
    const { sets } = getMockAdminData(NOW, records());
    expect(sets.find((s) => s.title === "Event Loop")).toEqual({
      setId: "node-event-loop",
      title: "Event Loop",
      setSlug: "node-event-loop",
      subjectName: "Node.js",
      subjectSlug: "nodejs",
      testsTaken: 46,
      studySessions: 38,
      studentsTested: 16,
      averageScore: 41,
    });
  });

  it("gives a set without made-up numbers no activity and no average", () => {
    const { sets } = getMockAdminData(NOW, records());
    expect(sets.find((s) => s.title === "Brand New Set")).toMatchObject({
      testsTaken: 0,
      studySessions: 0,
      studentsTested: 0,
      averageScore: null,
    });
  });

  it("lists every set in the records, in their order", () => {
    const { sets } = getMockAdminData(NOW, records());
    expect(sets.map((s) => s.setId)).toEqual(
      records().sets.map((s) => s.setId),
    );
  });

  it("takes each missed card's slugs and subject from its real set", () => {
    const renamedSubject = records({
      sets: [
        setRecord("my-loop", "Event Loop", "Node & Express", "node-express"),
      ],
    });
    const { cards } = getMockAdminData(NOW, renamedSubject);
    expect(cards.length).toBeGreaterThan(0);
    for (const card of cards) {
      expect(card).toMatchObject({
        setTitle: "Event Loop",
        setSlug: "my-loop",
        subjectName: "Node & Express",
        subjectSlug: "node-express",
      });
    }
    expect(cards[0]).toMatchObject({
      question:
        "What is the difference between the microtask and macrotask queues?",
      answers: 46,
      misses: 29,
    });
  });

  it("drops missed cards whose set title isn't among the records", () => {
    const { cards } = getMockAdminData(
      NOW,
      records({ sets: [setRecord("sql-joins", "Joins", "SQL", "sql")] }),
    );
    expect(cards.map((c) => c.setTitle)).toEqual(["Joins", "Joins"]);
    expect(getMockAdminData(NOW, records({ sets: [] })).cards).toEqual([]);
  });

  it("keeps all 12 missed cards when every seed set exists, with unique ids", () => {
    const { cards } = getMockAdminData(NOW, records());
    expect(cards).toHaveLength(12);
    const ids = cards.map((c) => c.cardId);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("passes the admins through unchanged", () => {
    const admins = [
      NINA,
      { ...NINA, id: "a2", name: "Someone New", cardsCreated: 0 },
    ];
    expect(getMockAdminData(NOW, records({ admins })).admins).toEqual(admins);
  });

  it("never gives misses above answers, or an average to an untested set", () => {
    const data = getMockAdminData(NOW, records());
    for (const c of data.cards) expect(c.misses).toBeLessThanOrEqual(c.answers);
    for (const set of data.sets) {
      if (set.studentsTested === 0) expect(set.averageScore).toBeNull();
    }
    for (const s of data.students) {
      if (s.testsTaken + s.studySessions === 0) {
        expect(s.lastActiveAt).toBeNull();
      }
    }
  });

  it("gives empty lists for an empty platform", () => {
    const data = getMockAdminData(NOW, { students: [], sets: [], admins: [] });
    expect(data.students).toEqual([]);
    expect(data.sets).toEqual([]);
    expect(data.cards).toEqual([]);
    expect(data.admins).toEqual([]);
  });

  it.each([
    ["noon", new Date(2026, 11, 9, 12).getTime()],
    ["just after midnight", new Date(2026, 11, 9, 0, 5).getTime()],
    ["exactly midnight", new Date(2026, 11, 9).getTime()],
    ["late evening", new Date(2026, 11, 9, 23, 59).getTime()],
    ["a daylight saving day", new Date(2026, 2, 8, 3, 30).getTime()],
  ])("puts no session in the future at %s", (_, now) => {
    const { testTimes, studyTimes } = getMockAdminData(now, records());
    expect(testTimes.length).toBeGreaterThan(0);
    expect(studyTimes.length).toBeGreaterThan(0);
    expect(Math.max(...testTimes, ...studyTimes)).toBeLessThanOrEqual(now);
  });

  it("spreads sessions over the last 182 days only", () => {
    const { testTimes, studyTimes } = getMockAdminData(NOW, records());
    const oldest = startOfDayBefore(NOW, 181);
    expect(Math.min(...testTimes, ...studyTimes)).toBeGreaterThanOrEqual(
      oldest,
    );
    // Today has some of each, so the calendars' last column isn't empty.
    const today = startOfDayBefore(NOW, 0);
    expect(testTimes.some((t) => t >= today)).toBe(true);
    expect(studyTimes.some((t) => t >= today)).toBe(true);
  });
});
