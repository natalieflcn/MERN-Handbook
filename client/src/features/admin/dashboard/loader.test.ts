import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as authApi from "../../auth/authApi";
import * as contentApi from "../../content/contentApi";
import { getActivityWeeks, getStreaks } from "../../dashboard/activity";
import { adminDashboardLoader } from "./loader";
import { getMockAdminData, type PlatformRecords } from "./mockAdminData";
import {
  getCardsByAdmin,
  getMostActiveStudents,
  getMostMissedCards,
  getNewestStudents,
  getPlatformOverview,
  getPopularSets,
  getStrugglingSets,
} from "./rankings";

// Noon on December 9, 2026, local time.
const NOW = new Date(2026, 11, 9, 12).getTime();
const DAY_MS = 24 * 60 * 60 * 1000;

// The seeded accounts are dated when they're created, so they're
// re-seeded under the fake clock, and the content goes back to the seed.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
  authApi.resetMockAccounts();
  authApi.seedMockUsers();
  contentApi.resetMockContent();
});

afterEach(() => {
  vi.useRealTimers();
  authApi.resetMockAccounts();
  authApi.seedMockUsers();
  contentApi.resetMockContent();
});

// The seeded subjects' sets, in subject then set order.
const SEED_SETS: PlatformRecords["sets"] = [
  ["js-scope", "Variables & Scope", "JavaScript", "javascript"],
  ["js-closures", "Closures", "JavaScript", "javascript"],
  ["js-async", "Promises & Async", "JavaScript", "javascript"],
  ["react-hooks", "Hooks", "React.js", "react"],
  ["react-rendering", "Rendering", "React.js", "react"],
  ["node-event-loop", "Event Loop", "Node.js", "nodejs"],
  ["sql-joins", "Joins", "SQL", "sql"],
].map(([setId, title, subjectName, subjectSlug]) => ({
  setId,
  title,
  setSlug: setId,
  subjectName,
  subjectSlug,
}));

// Every seeded account of a role, as the loader's records hold it.
async function seededRecords(): Promise<PlatformRecords> {
  const list = { query: "", direction: "desc" as const };
  const students: PlatformRecords["students"] = [];
  for (let page = 1; page <= 3; page++) {
    const { items } = await authApi.listStudents({
      ...list,
      sort: "joined",
      page,
    });
    students.push(
      ...items.map(({ id, name, email, joinedAt }) => ({
        id,
        name,
        email,
        joinedAt,
      })),
    );
  }
  const { items } = await authApi.listAdmins({
    ...list,
    sort: "cards",
    page: 1,
  });
  const admins = items.map(({ id, name, email, joinedAt, cardsCreated }) => ({
    id,
    name,
    email,
    joinedAt,
    cardsCreated,
  }));
  return { students, sets: SEED_SETS, admins };
}

describe("adminDashboardLoader", () => {
  it("works everything out from the seeded accounts and content at the current time", async () => {
    const source = getMockAdminData(NOW, await seededRecords());
    expect(await adminDashboardLoader()).toEqual({
      overview: getPlatformOverview(source, NOW),
      study: {
        weeks: getActivityWeeks(source.studyTimes, NOW),
        streaks: getStreaks(source.studyTimes, NOW),
      },
      tests: {
        weeks: getActivityWeeks(source.testTimes, NOW),
        streaks: getStreaks(source.testTimes, NOW),
      },
      newestStudents: getNewestStudents(source.students),
      mostActive: getMostActiveStudents(source.students),
      popularSets: getPopularSets(source.sets),
      strugglingSets: getStrugglingSets(source.sets),
      mostMissed: getMostMissedCards(source.cards),
      cardsByAdmin: getCardsByAdmin(source.admins),
    });
  });

  it("has no Most Improved list", async () => {
    expect(await adminDashboardLoader()).not.toHaveProperty("mostImproved");
  });

  it("gives 26-week calendars ending in the current week", async () => {
    const { study, tests } = await adminDashboardLoader();
    for (const { weeks } of [study, tests]) {
      expect(weeks).toHaveLength(26);
      const lastWeek = weeks[weeks.length - 1];
      expect(
        lastWeek.find((d) => !d.future && d.date === "2026-12-09"),
      ).toBeDefined();
    }
  });

  it("reads every page of students, so all 25 seeded students count", async () => {
    const { overview, newestStudents } = await adminDashboardLoader();
    expect(overview).toMatchObject({
      students: 25,
      platformAverage: 68,
      questionsAnswered: 4127,
    });
    // Isla Murray joined 90 days ago, last of 25: on page 3.
    expect(overview.testsTaken).toBe(
      [
        0, 6, 11, 4, 0, 19, 7, 3, 14, 27, 5, 0, 16, 9, 2, 24, 8, 12, 21, 0, 4,
        30, 10, 13, 6,
      ].reduce((a, b) => a + b, 0),
    );
    expect(newestStudents.map((s) => s.name).slice(0, 3)).toEqual([
      "Maya Chen",
      "Jordan Patel",
      "Sam Okafor",
    ]);
  });

  it("uses the real accounts' ids, emails and join dates", async () => {
    const [maya] = (await adminDashboardLoader()).newestStudents;
    const real = (
      await authApi.listStudents({
        query: "Maya",
        sort: "joined",
        direction: "desc",
        page: 1,
      })
    ).items[0];
    expect(maya).toMatchObject({
      id: real.id,
      email: "maya.chen@example.com",
      joinedAt: NOW - 2 * DAY_MS,
      testsTaken: 0,
      studySessions: 3,
    });
  });

  it("includes a new signup with no activity", async () => {
    await authApi.signup("Brand New", "brand.new@example.com", "password123");
    const { overview, newestStudents, mostActive } =
      await adminDashboardLoader();
    expect(overview.students).toBe(26);
    expect(overview.newStudents).toBeGreaterThanOrEqual(1);
    expect(newestStudents[0]).toMatchObject({
      name: "Brand New",
      testsTaken: 0,
      studySessions: 0,
      lastActiveAt: null,
    });
    expect(mostActive.map((s) => s.name)).not.toContain("Brand New");
  });

  it("lists the seeded admins with their card counts, most first", async () => {
    const { cardsByAdmin, overview } = await adminDashboardLoader();
    expect(cardsByAdmin.map((a) => [a.name, a.cardsCreated])).toEqual([
      ["Nina Ortiz", 64],
      ["Marcus Reid", 41],
      ["Elena Petrova", 27],
      ["Kofi Asante", 12],
      ["Ruth Abernathy", 5],
      ["Daniel Park", 0],
    ]);
    expect(cardsByAdmin[0]).toMatchObject({
      email: "nina.ortiz@example.com",
      joinedAt: NOW - 120 * DAY_MS,
    });
    expect(overview.cardsCreated).toBe(64 + 41 + 27 + 12 + 5);
  });

  it("reads every page of admins", async () => {
    for (let i = 1; i <= 6; i++) {
      await authApi.createAdmin(`extra${i}.admin@example.com`, "password123");
    }
    const { cardsByAdmin } = await adminDashboardLoader();
    expect(cardsByAdmin).toHaveLength(12);
  });

  it("counts cards an admin adds in the browser", async () => {
    const { cardsByAdmin: before } = await adminDashboardLoader();
    const nina = before[0];
    await contentApi.createCard(
      "javascript",
      "js-scope",
      { question: "Q?", answer: "A." },
      nina.id,
    );
    const { cardsByAdmin, overview } = await adminDashboardLoader();
    expect(cardsByAdmin[0]).toMatchObject({ id: nina.id, cardsCreated: 65 });
    expect(overview.cardsCreated).toBe(150);
  });

  it("links the seeded sets by their slugs and subjects", async () => {
    const { popularSets, mostMissed } = await adminDashboardLoader();
    expect(popularSets).toHaveLength(7);
    expect(popularSets.find((s) => s.title === "Hooks")).toMatchObject({
      setId: "react-hooks",
      setSlug: "react-hooks",
      subjectName: "React.js",
      subjectSlug: "react",
    });
    expect(mostMissed).toHaveLength(10);
    expect(mostMissed[0]).toMatchObject({
      setTitle: "Event Loop",
      setSlug: "node-event-loop",
      subjectName: "Node.js",
      subjectSlug: "nodejs",
    });
  });

  it("follows a renamed subject's new name and slug", async () => {
    await contentApi.updateSubject("nodejs", {
      name: "Node & Express",
      description: "",
      status: "published",
    });
    const { popularSets, mostMissed } = await adminDashboardLoader();
    expect(popularSets.find((s) => s.title === "Event Loop")).toMatchObject({
      subjectName: "Node & Express",
      subjectSlug: "node-express",
    });
    expect(mostMissed[0]).toMatchObject({
      subjectName: "Node & Express",
      subjectSlug: "node-express",
    });
  });

  it("drops a renamed set's activity and missed cards", async () => {
    await contentApi.updateSet("javascript", "js-closures", {
      title: "Closures & Scope Chains",
      description: "",
      status: "published",
    });
    const { popularSets, mostMissed } = await adminDashboardLoader();
    expect(popularSets.map((s) => s.title)).not.toContain(
      "Closures & Scope Chains",
    );
    expect(popularSets).toHaveLength(6);
    expect(mostMissed.map((c) => c.setTitle)).not.toContain("Closures");
  });

  it("reads every page of sets", async () => {
    // Joins moves to the 11th set of SQL, on page 2.
    await contentApi.deleteSet("sql", "sql-joins");
    for (let i = 1; i <= 10; i++) {
      await contentApi.createSet("sql", {
        title: `Filler ${i}`,
        description: "",
      });
    }
    await contentApi.createSet("sql", { title: "Joins", description: "" });
    const { popularSets } = await adminDashboardLoader();
    expect(popularSets.find((s) => s.title === "Joins")).toMatchObject({
      setSlug: "joins",
      subjectSlug: "sql",
      testsTaken: 55,
    });
  });

  it("reads every page of subjects", async () => {
    // Rendering moves to the 11th subject, on page 2.
    await contentApi.deleteSet("react", "react-rendering");
    for (let i = 1; i <= 6; i++) {
      await contentApi.createSubject({ name: `Filler ${i}`, description: "" });
    }
    const extra = await contentApi.createSubject({
      name: "Extra",
      description: "",
    });
    await contentApi.createSet(extra.id, {
      title: "Rendering",
      description: "",
    });
    expect((await contentApi.listSubjects(1)).pageCount).toBe(2);
    const { popularSets } = await adminDashboardLoader();
    expect(popularSets.find((s) => s.title === "Rendering")).toMatchObject({
      subjectName: "Extra",
      subjectSlug: "extra",
      testsTaken: 40,
    });
  });
});
