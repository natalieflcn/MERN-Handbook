import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../app.ts";
import { pool } from "../config/db.ts";
import { resetDatabase } from "./db.ts";
import { loggedIn } from "./helpers.ts";

// Phase 11: the student Dashboard. Scores are worked out from each student's
// latest test on each set (4 = 100, 3 = 80, 2 = 60, 1 = 40, expired = 0).

beforeEach(resetDatabase);

type Grade = number | "expired";

// A set with `cards` cards, in a subject made if it isn't there yet.
async function makeSet(
  subjectName: string,
  setName: string,
  cards: number,
  status: "published" | "draft" = "published",
) {
  const slug = subjectName.toLowerCase();
  const existing = await pool.query<{ id: string }>(
    "SELECT id FROM subjects WHERE slug = $1",
    [slug],
  );
  const subjectId =
    existing.rows[0]?.id ??
    (
      await pool.query<{ id: string }>(
        `INSERT INTO subjects (name, slug, description, status)
         VALUES ($1, $2, 'About it.', 'published') RETURNING id`,
        [subjectName, slug],
      )
    ).rows[0].id;
  const set = await pool.query<{ id: string }>(
    `INSERT INTO sets (subject_id, name, slug, description, status)
     VALUES ($1, $2, $3, 'About it.', $4) RETURNING id`,
    [subjectId, setName, setName.toLowerCase(), status],
  );
  const setId = set.rows[0].id;
  const cardIds: string[] = [];
  for (let i = 1; i <= cards; i++) {
    const card = await pool.query<{ id: string }>(
      `INSERT INTO flashcards (set_id, question, answer)
       VALUES ($1, $2, 'Answer.') RETURNING id`,
      [setId, `Question ${i}?`],
    );
    cardIds.push(card.rows[0].id);
  }
  return { setId, cardIds };
}

// Saves a finished test that ended `minutesAgo`, one grade per card in order.
async function saveTest(
  userId: string,
  set: { setId: string; cardIds: string[] },
  minutesAgo: number,
  grades: Grade[],
) {
  const { rows } = await pool.query<{ id: string }>(
    `INSERT INTO test_sessions
       (user_id, set_id, subject_name, set_name, timer_seconds, started_at, ended_at)
     VALUES ($1, $2, 'Subject', 'Set', 30,
             now() - make_interval(mins => $3 + 5), now() - make_interval(mins => $3))
     RETURNING id`,
    [userId, set.setId, minutesAgo],
  );
  for (let i = 0; i < grades.length; i++) {
    const grade = grades[i];
    await pool.query(
      `INSERT INTO test_responses
         (test_session_id, question_number, card_id, question, answer, grade, expired, clock_ms)
       VALUES ($1, $2, $3, 'Q?', 'A.', $4, $5, 1000)`,
      [
        rows[0].id,
        i + 1,
        set.cardIds[i],
        grade === "expired" ? 1 : grade,
        grade === "expired",
      ],
    );
  }
}

async function getDashboard(cookie: string) {
  const res = await request(app)
    .get("/api/v1/me/dashboard")
    .set("Cookie", cookie);
  expect(res.status).toBe(200);
  return res.body.data.data;
}

// A student with a known record. Latest scores by set:
//   JavaScript: A 90 (an older test scored 40), B 100  -> subject 95
//   CSS:        C 30 (3rd answer expired)               -> subject 30
//   HTML:       E 100, F 60, G 40                       -> subject 67
// Every set once: 420 / 6 = 70. The subjects' mean would be 192 / 3 = 64.
async function knownStudent() {
  const ana = await loggedIn("student");
  const a = await makeSet("JavaScript", "A", 4);
  const b = await makeSet("JavaScript", "B", 4);
  const c = await makeSet("CSS", "C", 2);
  const e = await makeSet("HTML", "E", 1);
  const f = await makeSet("HTML", "F", 2);
  const g = await makeSet("HTML", "G", 2);
  await saveTest(ana.id, a, 100, [1, 1, 1, 1]);
  await saveTest(ana.id, a, 10, [4, 4, 3, 3]);
  await saveTest(ana.id, b, 20, [4, 4, 4, 4]);
  await saveTest(ana.id, c, 30, [2, "expired"]);
  await saveTest(ana.id, e, 40, [4]);
  await saveTest(ana.id, f, 50, [2, 2]);
  await saveTest(ana.id, g, 5, [1, 1]);
  return { ana, a, b, c, e, f, g };
}

describe("GET /me/dashboard", () => {
  it("scores a set by its latest test, not the average of its tests", async () => {
    const { ana } = await knownStudent();
    const dashboard = await getDashboard(ana.cookie);

    const setA = dashboard.testedSets.find(
      (set: { name: string }) => set.name === "A",
    );
    expect(setA.score).toBe(90);
    expect(setA.attempts).toBe(2);
  });

  it("scores a subject as the mean of its tested sets only", async () => {
    const { ana } = await knownStudent();
    // An untested set in JavaScript must not pull its score down.
    await makeSet("JavaScript", "Untested", 3);
    const dashboard = await getDashboard(ana.cookie);

    const scores = Object.fromEntries(
      dashboard.subjects.map((s: { name: string; score: number }) => [
        s.name,
        s.score,
      ]),
    );
    expect(scores).toEqual({ JavaScript: 95, CSS: 30, HTML: 67 });
  });

  it("leaves out subjects with no tested set", async () => {
    const { ana } = await knownStudent();
    await makeSet("Python", "Nothing", 3);
    const dashboard = await getDashboard(ana.cookie);

    expect(
      dashboard.subjects.map((s: { name: string }) => s.name).sort(),
    ).toEqual(["CSS", "HTML", "JavaScript"]);
  });

  it("averages every tested set once, not the subjects' scores", async () => {
    const { ana } = await knownStudent();
    const { overview } = await getDashboard(ana.cookie);

    expect(overview.average).toBe(70);
  });

  it("counts questions answered across retakes, mastered from latest tests, and tests taken", async () => {
    const { ana } = await knownStudent();
    const { overview } = await getDashboard(ana.cookie);

    // Answered: A 4 + 4, B 4, C 2, E 1, F 2, G 2 = 19.
    expect(overview.questionsAnswered).toBe(19);
    // Mastered (latest grade 4): A 2, B 4, E 1 = 7. The expired one doesn't count.
    expect(overview.questionsMastered).toBe(7);
    expect(overview.testsTaken).toBe(7);
  });

  it("lists sets scoring below 60, lowest first, leaving out exactly 60", async () => {
    const { ana } = await knownStudent();
    const { needsReview } = await getDashboard(ana.cookie);

    // C (30) was tested before G (40), so this isn't just newest first.
    expect(
      needsReview.map((s: { name: string; score: number }) => [
        s.name,
        s.score,
      ]),
    ).toEqual([
      ["C", 30],
      ["G", 40],
    ]);
  });

  it("lists sets whose latest test scored 100 as mastered", async () => {
    const { ana, a } = await knownStudent();
    // A's older tests were worse and its latest is 90, so it isn't mastered.
    await saveTest(ana.id, a, 1, [4, 4, 4, 4]);
    const { masteredSets } = await getDashboard(ana.cookie);

    expect(masteredSets.map((s: { name: string }) => s.name)).toEqual([
      "A",
      "B",
      "E",
    ]);
  });

  it("lists every tested set, most recently tested first", async () => {
    const { ana } = await knownStudent();
    const { testedSets } = await getDashboard(ana.cookie);

    expect(testedSets.map((s: { name: string }) => s.name)).toEqual([
      "G",
      "A",
      "B",
      "C",
      "E",
      "F",
    ]);
  });

  it("names the strongest and weakest subject, and the best and worst set in each", async () => {
    const { ana } = await knownStudent();
    const { overview, subjects } = await getDashboard(ana.cookie);

    expect(overview.strongest.name).toBe("JavaScript");
    expect(overview.weakest.name).toBe("CSS");

    const byName = (name: string) =>
      subjects.find((s: { name: string }) => s.name === name);
    expect(byName("JavaScript").best.name).toBe("B");
    expect(byName("JavaScript").weakest.name).toBe("A");
    expect(byName("HTML").best.name).toBe("E");
    expect(byName("HTML").weakest.name).toBe("G");
    // CSS has one tested set, so it has no worst one.
    expect(byName("CSS").best.name).toBe("C");
    expect(byName("CSS").weakest).toBeNull();
  });

  it("leaves out another student's tests", async () => {
    const { ana, a } = await knownStudent();
    const bob = await loggedIn("student");
    await saveTest(bob.id, a, 1, [1, 1, 1, 1]);
    const other = await makeSet("Python", "P", 2);
    await saveTest(bob.id, other, 2, [4, 4]);

    const dashboard = await getDashboard(ana.cookie);
    expect(dashboard.overview.testsTaken).toBe(7);
    expect(dashboard.overview.average).toBe(70);
    expect(
      dashboard.subjects.map((s: { name: string }) => s.name),
    ).not.toContain("Python");

    const bobs = await getDashboard(bob.cookie);
    expect(bobs.overview.testsTaken).toBe(2);
    expect(bobs.overview.average).toBe(70); // A 40 and P 100
  });

  it("leaves a draft set out of the scores", async () => {
    const { ana } = await knownStudent();
    const draft = await makeSet("JavaScript", "Hidden", 2, "draft");
    await saveTest(ana.id, draft, 1, [1, 1]);
    const dashboard = await getDashboard(ana.cookie);

    expect(
      dashboard.testedSets.map((s: { name: string }) => s.name),
    ).not.toContain("Hidden");
    expect(dashboard.overview.average).toBe(70);
    expect(dashboard.needsReview.map((s: { name: string }) => s.name)).toEqual([
      "C",
      "G",
    ]);
  });

  it("gives a new student an empty dashboard", async () => {
    const ana = await loggedIn("student");
    await makeSet("JavaScript", "A", 3);
    const dashboard = await getDashboard(ana.cookie);

    expect(dashboard.overview).toMatchObject({
      testsTaken: 0,
      questionsAnswered: 0,
      questionsMastered: 0,
      average: null,
      strongest: null,
      weakest: null,
    });
    expect(dashboard.subjects).toEqual([]);
    expect(dashboard.testedSets).toEqual([]);
    expect(dashboard.needsReview).toEqual([]);
    expect(dashboard.masteredSets).toEqual([]);
    expect(dashboard.testTimes).toEqual([]);
    expect(dashboard.studyTimes).toEqual([]);
  });

  it("gives the times of tests and study sessions for the calendars", async () => {
    const { ana, a } = await knownStudent();
    await pool.query(
      `INSERT INTO study_sessions (user_id, set_id, card_count, started_at, ended_at)
       VALUES ($1, $2, 4, now() - interval '20 minutes', now() - interval '15 minutes')`,
      [ana.id, a.setId],
    );
    const dashboard = await getDashboard(ana.cookie);

    expect(dashboard.testTimes).toHaveLength(7);
    expect(dashboard.studyTimes).toHaveLength(1);
  });
});
