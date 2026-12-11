import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../app.ts";
import { pool } from "../config/db.ts";
import { resetDatabase } from "./db.ts";
import { createUser, loggedIn } from "./helpers.ts";

// Phase 12: the admin Dashboard and the admin Users pages. Scores are worked
// out from each student's latest test on each set (4 = 100, 3 = 80, 2 = 60,
// 1 = 40, expired = 0).

beforeEach(resetDatabase);

type Grade = number | "expired";
interface TestSet {
  setId: string;
  cardIds: string[];
}

// A set with `cards` cards, in a subject made if it isn't there yet. Content
// is credited to `createdBy` when given.
async function makeSet(
  subjectName: string,
  setName: string,
  cards: number,
  createdBy: string | null = null,
): Promise<TestSet> {
  const slug = subjectName.toLowerCase();
  const existing = await pool.query<{ id: string }>(
    "SELECT id FROM subjects WHERE slug = $1",
    [slug],
  );
  const subjectId =
    existing.rows[0]?.id ??
    (
      await pool.query<{ id: string }>(
        `INSERT INTO subjects (name, slug, description, status, created_by)
         VALUES ($1, $2, 'About it.', 'published', $3) RETURNING id`,
        [subjectName, slug, createdBy],
      )
    ).rows[0].id;
  const set = await pool.query<{ id: string }>(
    `INSERT INTO sets (subject_id, name, slug, description, status, created_by)
     VALUES ($1, $2, $3, 'About it.', 'published', $4) RETURNING id`,
    [subjectId, setName, setName.toLowerCase(), createdBy],
  );
  const setId = set.rows[0].id;
  const cardIds: string[] = [];
  for (let i = 1; i <= cards; i++) {
    const card = await pool.query<{ id: string }>(
      `INSERT INTO flashcards (set_id, question, answer, created_by)
       VALUES ($1, $2, 'Answer.', $3) RETURNING id`,
      [setId, `${setName} question ${i}?`, createdBy],
    );
    cardIds.push(card.rows[0].id);
  }
  return { setId, cardIds };
}

// Saves a finished test that ended `minutesAgo`, one grade per card in order.
async function saveTest(
  userId: string,
  set: TestSet,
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

async function saveStudy(userId: string, set: TestSet, daysAgo = 0) {
  await pool.query(
    `INSERT INTO study_sessions (user_id, set_id, card_count, started_at, ended_at)
     VALUES ($1, $2, 3, now() - make_interval(days => $3, mins => 10),
             now() - make_interval(days => $3, mins => 5))`,
    [userId, set.setId, daysAgo],
  );
}

// A student who joined `daysAgo` days ago.
async function student(name: string, daysAgo = 0) {
  const user = await createUser({ name });
  await pool.query(
    "UPDATE users SET created_at = now() - make_interval(days => $2) WHERE id = $1",
    [user.id, daysAgo],
  );
  return user;
}

async function get(url: string, cookie: string) {
  const res = await request(app).get(url).set("Cookie", cookie);
  expect(res.status).toBe(200);
  return res;
}

interface Named {
  name: string;
}
const names = (rows: Named[]) => rows.map((row) => row.name);

// ---- Admin Dashboard ------------------------------------------------------

describe("GET /admin/dashboard", () => {
  const URL = "/api/v1/admin/dashboard";

  it("counts the platform's students, tests, sessions, questions and average", async () => {
    const admin = await loggedIn("admin");
    const ana = await student("Ana", 30);
    const bob = await student("Bob", 2);
    await student("Cy", 20);
    const one = await makeSet("JavaScript", "One", 2);
    const two = await makeSet("JavaScript", "Two", 2);
    await saveTest(ana.id, one, 60, [4, 4]); // 100
    await saveTest(ana.id, one, 10, [2, 2]); // 60, the latest
    await saveTest(bob.id, two, 20, [4, 4]); // 100
    await saveStudy(bob.id, one, 1); // active 1 day ago
    await saveStudy(ana.id, two, 12); // too old to be this week's activity

    const { overview } = (await get(URL, admin.cookie)).body.data.data;

    expect(overview).toMatchObject({
      students: 3,
      testsTaken: 3,
      studySessions: 2,
      questionsAnswered: 6,
      cardsCreated: 4,
      newStudents: 1, // only Bob joined in the last 7 days
      activeStudents: 2, // Ana tested 10 minutes ago, Bob 20 and studied
    });
    // Latest scores 60 and 100: the mean is 80 (all tests would give 87).
    expect(overview.platformAverage).toBe(80);
  });

  it("counts a student as active only for activity in the last 7 days", async () => {
    const admin = await loggedIn("admin");
    const ana = await student("Ana", 30);
    const bob = await student("Bob", 30);
    const set = await makeSet("JavaScript", "One", 2);
    await saveStudy(ana.id, set, 3);
    await saveStudy(bob.id, set, 10);

    const { overview } = (await get(URL, admin.cookie)).body.data.data;
    expect(overview.activeStudents).toBe(1);
  });

  it("counts cards by the admin who created them, leaving out deleted cards and including admins with none", async () => {
    const admin = await loggedIn("admin");
    const other = await createUser({ role: "admin", name: "Other" });
    const idle = await createUser({ role: "admin", name: "Idle" });
    const mine = await makeSet("JavaScript", "Mine", 5, admin.id);
    await makeSet("CSS", "Theirs", 2, other.id);
    await pool.query("DELETE FROM flashcards WHERE id = ANY($1)", [
      mine.cardIds.slice(0, 2),
    ]);

    const { overview, cardsByAdmin } = (await get(URL, admin.cookie)).body.data
      .data;

    expect(overview.cardsCreated).toBe(5); // 3 + 2
    expect(
      cardsByAdmin.map((a: { id: string; cardsCreated: number }) => [
        a.id,
        a.cardsCreated,
      ]),
    ).toEqual([
      [admin.id, 3],
      [other.id, 2],
      [idle.id, 0],
    ]);
  });

  it("shows at most 10 rows in the ranked tables but every admin", async () => {
    const admin = await loggedIn("admin");
    for (let i = 0; i < 11; i++) await createUser({ role: "admin" });
    const set = await makeSet("JavaScript", "One", 3);
    for (let i = 1; i <= 12; i++) {
      const user = await student(`Student ${i}`, i);
      await saveStudy(user.id, set);
    }
    // 12 sets, each with one study session, to fill Popular Sets.
    for (let i = 1; i <= 12; i++) {
      const extra = await makeSet("CSS", `Set ${i}`, 1);
      await saveStudy(admin.id, extra);
    }

    const dashboard = (await get(URL, admin.cookie)).body.data.data;

    expect(dashboard.newestStudents).toHaveLength(10);
    expect(dashboard.mostActive).toHaveLength(10);
    expect(dashboard.popularSets).toHaveLength(10);
    expect(dashboard.cardsByAdmin).toHaveLength(12);
  });

  it("lists the newest students first", async () => {
    const admin = await loggedIn("admin");
    await student("Old", 30);
    await student("New", 1);
    await student("Middle", 10);

    const { newestStudents } = (await get(URL, admin.cookie)).body.data.data;
    expect(names(newestStudents)).toEqual(["New", "Middle", "Old"]);
  });

  it("ranks Most Active students and Popular Sets by tests and study sessions together", async () => {
    const admin = await loggedIn("admin");
    const x = await student("Mixed", 5); // 1 test + 2 study = 3
    const y = await student("Tester", 5); // 2 tests = 2
    const z = await student("Studier", 5); // 1 study = 1
    await student("Idle", 5); // nothing: left out
    const busy = await makeSet("JavaScript", "Busy", 2); // 3 tests + 2 study...
    const quiet = await makeSet("JavaScript", "Quiet", 2);
    await saveTest(x.id, busy, 30, [4, 4]);
    await saveStudy(x.id, busy, 1);
    await saveStudy(x.id, quiet, 2);
    await saveTest(y.id, quiet, 40, [4, 4]);
    await saveTest(y.id, quiet, 20, [4, 4]);
    await saveStudy(z.id, quiet, 1);

    const { mostActive, popularSets } = (await get(URL, admin.cookie)).body.data
      .data;

    expect(
      mostActive.map(
        (s: { name: string; testsTaken: number; studySessions: number }) => [
          s.name,
          s.testsTaken,
          s.studySessions,
        ],
      ),
    ).toEqual([
      ["Mixed", 1, 2],
      ["Tester", 2, 0],
      ["Studier", 0, 1],
    ]);
    // Quiet: 2 tests + 2 study = 4. Busy: 1 test + 1 study = 2.
    expect(names(popularSets)).toEqual(["Quiet", "Busy"]);
  });

  it("lists Struggling Sets only when 3 students tested them, by their latest scores", async () => {
    const admin = await loggedIn("admin");
    const hard = await makeSet("JavaScript", "Hard", 2);
    const few = await makeSet("JavaScript", "Few", 2);
    const easy = await makeSet("JavaScript", "Easy", 2);
    for (let i = 1; i <= 3; i++) {
      const user = await student(`Student ${i}`);
      await saveTest(user.id, hard, 100, [4, 4]); // 100, replaced by a later test
      await saveTest(user.id, hard, 10, [1, 1]); // 40
      await saveTest(user.id, easy, 20, [4, 4]); // 100
      if (i <= 2) await saveTest(user.id, few, 30, [1, 1]); // 40, only 2 students
    }

    const { strugglingSets } = (await get(URL, admin.cookie)).body.data.data;

    expect(
      strugglingSets.map(
        (s: { name: string; averageScore: number; studentsTested: number }) => [
          s.name,
          s.averageScore,
          s.studentsTested,
        ],
      ),
    ).toEqual([
      ["Hard", 40, 3], // all tests would average 70
      ["Easy", 100, 3],
    ]);
  });

  it("ranks Most Missed cards by miss rate, counting grade 1 and expired answers", async () => {
    const admin = await loggedIn("admin");
    const set = await makeSet("JavaScript", "One", 3);
    const [always, half, never] = set.cardIds;
    const users = [];
    for (let i = 1; i <= 4; i++) users.push(await student(`Student ${i}`));
    // Card 1 is missed once of once; card 2 twice of four (one expired);
    // card 3 never.
    await saveTest(users[0].id, { ...set, cardIds: [always] }, 50, [1]);
    await saveTest(users[0].id, { ...set, cardIds: [half] }, 40, [1]);
    await saveTest(users[1].id, { ...set, cardIds: [half] }, 40, ["expired"]);
    await saveTest(users[2].id, { ...set, cardIds: [half] }, 40, [4]);
    await saveTest(users[3].id, { ...set, cardIds: [half] }, 40, [3]);
    for (const user of users) {
      await saveTest(user.id, { ...set, cardIds: [never] }, 30, [4]);
    }

    const { mostMissed } = (await get(URL, admin.cookie)).body.data.data;

    expect(
      mostMissed.map(
        (c: { cardId: string; answers: number; misses: number }) => [
          c.cardId,
          c.answers,
          c.misses,
        ],
      ),
    ).toEqual([
      [always, 1, 1],
      [half, 4, 2],
      [never, 4, 0],
    ]);
  });
});

// ---- Admin Users ----------------------------------------------------------

describe("GET /admin/users", () => {
  const URL = "/api/v1/admin/users";

  it("lists students 10 to a page, newest first, with the page details", async () => {
    const admin = await loggedIn("admin");
    for (let i = 1; i <= 12; i++) await student(`Student ${i}`, 20 - i);
    await createUser({ role: "admin", name: "Not a student" });

    const first = (await get(URL, admin.cookie)).body;
    expect(first.results).toBe(10);
    expect(first.pagination).toMatchObject({
      page: 1,
      pageCount: 2,
      total: 12,
    });
    expect(first.data.data[0].name).toBe("Student 12"); // joined most recently

    const second = (await get(`${URL}?page=2`, admin.cookie)).body;
    expect(names(second.data.data)).toEqual(["Student 2", "Student 1"]);
  });

  it("lists admins with ?role=admin, with what they created", async () => {
    const admin = await loggedIn("admin");
    await student("Ana");
    await makeSet("JavaScript", "One", 3, admin.id);

    const { data } = (await get(`${URL}?role=admin`, admin.cookie)).body;
    expect(data.data).toHaveLength(1);
    expect(data.data[0]).toMatchObject({
      id: admin.id,
      subjectsCreated: 1,
      setsCreated: 1,
      cardsCreated: 3,
    });
  });

  it("searches anywhere in the name, ignoring case", async () => {
    const admin = await loggedIn("admin");
    await student("Banana Split");
    await student("ANALYST");
    await student("Carl");

    const res = await get(`${URL}?query=ana`, admin.cookie);
    expect(names(res.body.data.data).sort()).toEqual([
      "ANALYST",
      "Banana Split",
    ]);
    expect(res.body.pagination.total).toBe(2);
  });

  it("sorts students by name in both directions", async () => {
    const admin = await loggedIn("admin");
    await student("Bea");
    await student("Cy");
    await student("Al");

    const asc = await get(`${URL}?sort=name`, admin.cookie);
    expect(names(asc.body.data.data)).toEqual(["Al", "Bea", "Cy"]);
    const desc = await get(`${URL}?sort=name&direction=desc`, admin.cookie);
    expect(names(desc.body.data.data)).toEqual(["Cy", "Bea", "Al"]);
  });

  it("sorts by newest or oldest joined", async () => {
    const admin = await loggedIn("admin");
    await student("Middle", 5);
    await student("Oldest", 9);
    await student("Newest", 1);

    const newest = await get(`${URL}?sort=joined&direction=desc`, admin.cookie);
    expect(names(newest.body.data.data)).toEqual([
      "Newest",
      "Middle",
      "Oldest",
    ]);
    const oldest = await get(`${URL}?sort=joined&direction=asc`, admin.cookie);
    expect(names(oldest.body.data.data)).toEqual([
      "Oldest",
      "Middle",
      "Newest",
    ]);
  });

  it("sorts by score with students who have no tests last, either way", async () => {
    const admin = await loggedIn("admin");
    const high = await student("High");
    const low = await student("Low");
    await student("Untested");
    const one = await makeSet("JavaScript", "One", 2);
    const two = await makeSet("JavaScript", "Two", 2);
    await saveTest(high.id, one, 50, [1, 1]); // replaced
    await saveTest(high.id, one, 10, [4, 4]); // 100
    await saveTest(low.id, two, 10, [2, 2]); // 60

    const desc = await get(`${URL}?sort=score&direction=desc`, admin.cookie);
    expect(
      desc.body.data.data.map(
        (s: { name: string; averageScore: number | null }) => [
          s.name,
          s.averageScore,
        ],
      ),
    ).toEqual([
      ["High", 100],
      ["Low", 60],
      ["Untested", null],
    ]);
    const asc = await get(`${URL}?sort=score&direction=asc`, admin.cookie);
    expect(names(asc.body.data.data)).toEqual(["Low", "High", "Untested"]);
  });

  it("sorts admins by most or fewest cards created", async () => {
    const admin = await loggedIn("admin");
    const few = await createUser({ role: "admin", name: "Few" });
    const many = await createUser({ role: "admin", name: "Many" });
    await makeSet("JavaScript", "Mine", 1, admin.id);
    await makeSet("CSS", "Theirs", 4, many.id);

    const most = await get(
      `${URL}?role=admin&sort=cards&direction=desc`,
      admin.cookie,
    );
    expect(most.body.data.data.map((a: { id: string }) => a.id)).toEqual([
      many.id,
      admin.id,
      few.id,
    ]);
    const fewest = await get(
      `${URL}?role=admin&sort=cards&direction=asc`,
      admin.cookie,
    );
    expect(fewest.body.data.data.map((a: { id: string }) => a.id)).toEqual([
      few.id,
      admin.id,
      many.id,
    ]);
  });
});

describe("GET /admin/users/:userId", () => {
  it("gives a student's stats by the dashboard's rules", async () => {
    const admin = await loggedIn("admin");
    const ana = await student("Ana");
    const one = await makeSet("JavaScript", "One", 2);
    const two = await makeSet("JavaScript", "Two", 2);
    await saveTest(ana.id, one, 60, [1, 1]); // 40, replaced
    await saveTest(ana.id, one, 20, [4, 3]); // 90, one mastered
    await saveTest(ana.id, two, 10, [2, 2]); // 60

    const { data } = (await get(`/api/v1/admin/users/${ana.id}`, admin.cookie))
      .body.data;

    expect(data).toMatchObject({
      id: ana.id,
      role: "student",
      averageScore: 75, // (90 + 60) / 2; all tests would give 63
      testsTaken: 3,
      questionsAnswered: 6,
      questionsMastered: 1,
    });
    expect(data.lastActiveAt).not.toBeNull();
  });

  it("gives a student with no tests no score and no activity", async () => {
    const admin = await loggedIn("admin");
    const ana = await student("Ana");

    const { data } = (await get(`/api/v1/admin/users/${ana.id}`, admin.cookie))
      .body.data;
    expect(data).toMatchObject({
      averageScore: null,
      testsTaken: 0,
      questionsAnswered: 0,
      questionsMastered: 0,
      lastActiveAt: null,
    });
  });

  it("gives an admin the subjects, sets and cards they created that still exist", async () => {
    const admin = await loggedIn("admin");
    const other = await createUser({ role: "admin" });
    const mine = await makeSet("JavaScript", "One", 4, admin.id);
    await makeSet("CSS", "Two", 2, admin.id);
    await makeSet("HTML", "Theirs", 5, other.id);
    await pool.query("DELETE FROM flashcards WHERE id = $1", [mine.cardIds[0]]);
    await pool.query("DELETE FROM sets WHERE slug = 'two'");

    const { data } = (
      await get(`/api/v1/admin/users/${admin.id}`, admin.cookie)
    ).body.data;
    expect(data).toMatchObject({
      role: "admin",
      subjectsCreated: 2,
      setsCreated: 1,
      cardsCreated: 3,
    });
  });
});

describe("GET /admin/users/:userId/test-sessions", () => {
  it("lists a student's tests newest first, 10 to a page", async () => {
    const admin = await loggedIn("admin");
    const ana = await student("Ana");
    const bob = await student("Bob");
    const set = await makeSet("JavaScript", "One", 2);
    for (let i = 1; i <= 12; i++) await saveTest(ana.id, set, i * 10, [4, 2]);
    await saveTest(bob.id, set, 1, [1, 1]); // not Ana's

    const url = `/api/v1/admin/users/${ana.id}/test-sessions`;
    const first = (await get(url, admin.cookie)).body;
    expect(first.pagination).toMatchObject({
      page: 1,
      pageCount: 2,
      total: 12,
    });
    expect(first.data.data).toHaveLength(10);
    expect(first.data.data[0]).toMatchObject({
      subjectName: "JavaScript",
      setName: "One",
      questionCount: 2,
      score: 80,
    });
    const times = first.data.data.map((t: { endedAt: string }) =>
      new Date(t.endedAt).getTime(),
    );
    expect(times).toEqual([...times].sort((a, b) => b - a));

    const second = (await get(`${url}?page=2`, admin.cookie)).body;
    expect(second.data.data).toHaveLength(2);
  });
});
