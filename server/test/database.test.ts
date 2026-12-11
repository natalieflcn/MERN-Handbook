import { spawnSync } from "node:child_process";
import { beforeEach, describe, expect, it } from "vitest";
import { pool } from "../config/db.ts";
import { resetDatabase } from "./db.ts";

// Phase 6: the schema itself. These insert rows with SQL, without the API,
// to check that the database refuses bad data even if the API let it through.

// Postgres error codes: https://www.postgresql.org/docs/current/errcodes-appendix.html
const UNIQUE = "23505";
const CHECK = "23514";

// ---- Helpers: each inserts one row and returns its id --------------------

async function insertUser(email: string, role = "student") {
  const { rows } = await pool.query<{ id: string }>(
    `INSERT INTO users (name, email, password, role)
     VALUES ('Someone', $1, 'hash', $2) RETURNING id`,
    [email, role],
  );
  return rows[0].id;
}

async function insertSubject(name: string, slug: string, createdBy?: string) {
  const { rows } = await pool.query<{ id: string }>(
    `INSERT INTO subjects (name, slug, description, created_by)
     VALUES ($1, $2, 'About it.', $3) RETURNING id`,
    [name, slug, createdBy ?? null],
  );
  return rows[0].id;
}

async function insertSet(subjectId: string, name: string, slug: string) {
  const { rows } = await pool.query<{ id: string }>(
    `INSERT INTO sets (subject_id, name, slug, description)
     VALUES ($1, $2, $3, 'About it.') RETURNING id`,
    [subjectId, name, slug],
  );
  return rows[0].id;
}

async function insertCard(setId: string) {
  const { rows } = await pool.query<{ id: string }>(
    `INSERT INTO flashcards (set_id, question, answer)
     VALUES ($1, 'Q?', 'A.') RETURNING id`,
    [setId],
  );
  return rows[0].id;
}

async function insertTest(userId: string, setId: string, startedAt: string) {
  const { rows } = await pool.query<{ id: string }>(
    `INSERT INTO test_sessions
       (user_id, set_id, subject_name, set_name, timer_seconds, started_at, ended_at)
     VALUES ($1, $2, 'Subject', 'Set', 30, $3, $3::timestamptz + interval '5 minutes')
     RETURNING id`,
    [userId, setId, startedAt],
  );
  return rows[0].id;
}

async function count(table: string) {
  const { rows } = await pool.query<{ n: number }>(
    `SELECT COUNT(*)::int AS n FROM ${table}`,
  );
  return rows[0].n;
}

// A subject with one set of one card, for the tests that need content.
async function someContent() {
  const subjectId = await insertSubject("JavaScript", "javascript");
  const setId = await insertSet(subjectId, "Basics", "basics");
  const cardId = await insertCard(setId);
  return { subjectId, setId, cardId };
}

beforeEach(resetDatabase);

// ---- The seed ------------------------------------------------------------

describe("the seed", () => {
  function runSeed() {
    // process.env already points at the test database (vitest.config.ts).
    return spawnSync("node_modules/.bin/tsx", ["scripts/seed.ts"], {
      env: process.env,
      encoding: "utf8",
    });
  }

  it("fills an empty database, then refuses to run again", async () => {
    const first = runSeed();
    expect(first.status).toBe(0);
    expect(await count("users")).toBe(2);
    expect(await count("subjects")).toBeGreaterThan(0);
    expect(await count("flashcards")).toBeGreaterThan(0);

    const second = runSeed();
    expect(second.status).not.toBe(0);
    expect(second.stderr).toContain("already has data");
    expect(await count("users")).toBe(2);
  }, 30_000);
});

// ---- Users ---------------------------------------------------------------

describe("users", () => {
  it("refuses a second account with the same email in any case", async () => {
    await insertUser("ana@mail.com");
    await expect(insertUser("Ana@Mail.com")).rejects.toMatchObject({
      code: UNIQUE,
      constraint: "users_email_unique",
    });
  });

  it("refuses a role other than student or admin", async () => {
    await expect(insertUser("ana@mail.com", "teacher")).rejects.toMatchObject({
      code: CHECK,
    });
  });
});

// ---- Content -------------------------------------------------------------

describe("content", () => {
  it("refuses the reserved slugs new and edit", async () => {
    await expect(insertSubject("New", "new")).rejects.toMatchObject({
      code: CHECK,
    });
    const subjectId = await insertSubject("JavaScript", "javascript");
    await expect(insertSet(subjectId, "Edit", "edit")).rejects.toMatchObject({
      code: CHECK,
    });
  });

  it("refuses a duplicate set name within a subject, not across subjects", async () => {
    const js = await insertSubject("JavaScript", "javascript");
    const sql = await insertSubject("SQL", "sql");
    await insertSet(js, "Basics", "basics");

    await expect(insertSet(js, "BASICS", "basics-2")).rejects.toMatchObject({
      code: UNIQUE,
      constraint: "sets_name_unique",
    });
    await expect(insertSet(sql, "Basics", "basics")).resolves.toBeDefined();
  });

  it("refuses a status other than draft or published", async () => {
    const subjectId = await insertSubject("JavaScript", "javascript");
    await expect(
      pool.query("UPDATE subjects SET status = 'archived' WHERE id = $1", [
        subjectId,
      ]),
    ).rejects.toMatchObject({ code: CHECK });
  });

  it("deleting a subject deletes its sets and cards", async () => {
    const { subjectId } = await someContent();
    await pool.query("DELETE FROM subjects WHERE id = $1", [subjectId]);
    expect(await count("sets")).toBe(0);
    expect(await count("flashcards")).toBe(0);
  });

  it("deleting an admin keeps their content, with no creator", async () => {
    const adminId = await insertUser("admin@mail.com", "admin");
    const subjectId = await insertSubject("JavaScript", "javascript", adminId);
    await pool.query("DELETE FROM users WHERE id = $1", [adminId]);

    const { rows } = await pool.query(
      "SELECT created_by FROM subjects WHERE id = $1",
      [subjectId],
    );
    expect(rows).toEqual([{ created_by: null }]);
  });

  it("sorts names naturally: Week 2 before Week 10", async () => {
    await insertSubject("Week 10", "week-10");
    await insertSubject("week 2", "week-2");
    await insertSubject("Week 1", "week-1");
    const { rows } = await pool.query(
      "SELECT name FROM subjects ORDER BY name",
    );
    expect(rows.map((row) => row.name)).toEqual([
      "Week 1",
      "week 2",
      "Week 10",
    ]);
  });
});

// ---- Tests (Test Mode) ---------------------------------------------------

describe("saved tests", () => {
  const START = "2026-12-01T10:00:00Z";

  it("refuses a second test by the same student with the same start time", async () => {
    const { setId } = await someContent();
    const ana = await insertUser("ana@mail.com");
    const ben = await insertUser("ben@mail.com");
    await insertTest(ana, setId, START);

    await expect(insertTest(ana, setId, START)).rejects.toMatchObject({
      code: UNIQUE,
      constraint: "test_sessions_start_unique",
    });
    // Another student can start at the same moment.
    await expect(insertTest(ben, setId, START)).resolves.toBeDefined();
  });

  it("refuses an expired answer graded above 1, and grades outside 1-4", async () => {
    const { setId, cardId } = await someContent();
    const testId = await insertTest(
      await insertUser("ana@mail.com"),
      setId,
      START,
    );
    const insertResponse = (grade: number, expired: boolean) =>
      pool.query(
        `INSERT INTO test_responses
           (test_session_id, question_number, card_id, question, answer, grade, expired, clock_ms)
         VALUES ($1, 1, $2, 'Q?', 'A.', $3, $4, 1000)`,
        [testId, cardId, grade, expired],
      );

    await expect(insertResponse(3, true)).rejects.toMatchObject({
      code: CHECK,
    });
    await expect(insertResponse(5, false)).rejects.toMatchObject({
      code: CHECK,
    });
    await expect(insertResponse(0, false)).rejects.toMatchObject({
      code: CHECK,
    });
    await expect(insertResponse(1, true)).resolves.toBeDefined();
  });

  it("deleting a set keeps its tests in the student's history", async () => {
    const { setId } = await someContent();
    const testId = await insertTest(
      await insertUser("ana@mail.com"),
      setId,
      START,
    );
    await pool.query("DELETE FROM sets WHERE id = $1", [setId]);

    const { rows } = await pool.query(
      "SELECT set_id, set_name FROM test_sessions WHERE id = $1",
      [testId],
    );
    expect(rows).toEqual([{ set_id: null, set_name: "Set" }]);
  });

  it("deleting a student deletes their tests and answers", async () => {
    const { setId, cardId } = await someContent();
    const ana = await insertUser("ana@mail.com");
    const testId = await insertTest(ana, setId, START);
    await pool.query(
      `INSERT INTO test_responses
         (test_session_id, question_number, card_id, question, answer, grade, clock_ms)
       VALUES ($1, 1, $2, 'Q?', 'A.', 4, 1000)`,
      [testId, cardId],
    );
    await pool.query("DELETE FROM users WHERE id = $1", [ana]);

    expect(await count("test_sessions")).toBe(0);
    expect(await count("test_responses")).toBe(0);
  });
});
