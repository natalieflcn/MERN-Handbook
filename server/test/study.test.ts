import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../app.ts";
import { pool } from "../config/db.ts";
import { resetDatabase } from "./db.ts";
import { loggedIn, publishedSet } from "./helpers.ts";

// Phase 9: Study Mode. The API supplies each card's starting grade (the
// student's grade on it in their latest test that had it) and saves
// finished study sessions. The session itself runs in the browser.

beforeEach(resetDatabase);

// The set's card ids, in order.
async function cardIds(setId: string) {
  const { rows } = await pool.query<{ id: string }>(
    "SELECT id FROM flashcards WHERE set_id = $1 ORDER BY id",
    [setId],
  );
  return rows.map((row) => row.id);
}

// Saves a finished test, ended `minutesAgo`, with these grades by card id
// (an "expired" grade is saved as 1, expired).
async function saveTest(
  userId: string,
  setId: string,
  minutesAgo: number,
  grades: Record<string, number | "expired">,
) {
  const { rows } = await pool.query<{ id: string }>(
    `INSERT INTO test_sessions
       (user_id, set_id, subject_name, set_name, timer_seconds, started_at, ended_at)
     VALUES ($1, $2, 'JavaScript', 'Basics', 30,
             now() - make_interval(mins => $3 + 5), now() - make_interval(mins => $3))
     RETURNING id`,
    [userId, setId, minutesAgo],
  );
  let questionNumber = 1;
  for (const [cardId, grade] of Object.entries(grades)) {
    await pool.query(
      `INSERT INTO test_responses
         (test_session_id, question_number, card_id, question, answer, grade, expired, clock_ms)
       VALUES ($1, $2, $3, 'Q?', 'A.', $4, $5, 1000)`,
      [
        rows[0].id,
        questionNumber++,
        cardId,
        grade === "expired" ? 1 : grade,
        grade === "expired",
      ],
    );
  }
}

// What GET /cards/study gives each card as its starting grade, by card id.
async function startingGrades(url: string, cookie?: string) {
  const req = request(app).get(`${url}/cards/study`);
  const res = await (cookie ? req.set("Cookie", cookie) : req);
  expect(res.status).toBe(200);
  return Object.fromEntries(
    res.body.data.data.map((card: { id: string; lastGrade: number | null }) => [
      card.id,
      card.lastGrade,
    ]),
  );
}

// ---- Starting grades ------------------------------------------------------

describe("GET /cards/study", () => {
  it("gives guests every card, with no grades", async () => {
    const { url, setId } = await publishedSet(5);
    const [a, b, c, d, e] = await cardIds(setId);

    expect(await startingGrades(url)).toEqual({
      [a]: null,
      [b]: null,
      [c]: null,
      [d]: null,
      [e]: null,
    });
  });

  it("gives a student each card's grade from their latest test", async () => {
    const { url, setId } = await publishedSet(3);
    const [a, b, c] = await cardIds(setId);
    const ana = await loggedIn("student");
    await saveTest(ana.id, setId, 60, { [a]: 2, [b]: 4 });
    await saveTest(ana.id, setId, 10, { [a]: 4, [b]: "expired" });

    // The newer test wins; an expired question counts as 1; an untested
    // card has no grade.
    expect(await startingGrades(url, ana.cookie)).toEqual({
      [a]: 4,
      [b]: 1,
      [c]: null,
    });
  });

  it("uses the latest test that had the card, if the newest didn't", async () => {
    const { url, setId } = await publishedSet(2);
    const [a, b] = await cardIds(setId);
    const ana = await loggedIn("student");
    // Card b was added after the first test, then tested alone.
    await saveTest(ana.id, setId, 60, { [a]: 3 });
    await saveTest(ana.id, setId, 10, { [b]: 2 });

    expect(await startingGrades(url, ana.cookie)).toEqual({ [a]: 3, [b]: 2 });
  });

  it("ignores other students' tests", async () => {
    const { url, setId } = await publishedSet(1);
    const [a] = await cardIds(setId);
    const ana = await loggedIn("student");
    const ben = await loggedIn("student");
    await saveTest(ana.id, setId, 10, { [a]: 4 });

    expect(await startingGrades(url, ben.cookie)).toEqual({ [a]: null });
  });
});

// ---- Saving a finished study session --------------------------------------

describe("POST /study-sessions", () => {
  const minutesAgo = (n: number) =>
    new Date(Date.now() - n * 60_000).toISOString();

  function saveSession(url: string, cookie: string, body: object) {
    return request(app)
      .post(`${url}/study-sessions`)
      .set("Cookie", cookie)
      .send(body);
  }

  async function savedSessions() {
    const { rows } = await pool.query(
      `SELECT user_id AS "userId", set_id AS "setId", card_count AS "cardCount"
       FROM study_sessions`,
    );
    return rows;
  }

  it("saves the session for this student, with the set's card count", async () => {
    const { url, setId } = await publishedSet(4);
    const ana = await loggedIn("student");

    const res = await saveSession(url, ana.cookie, {
      startedAt: minutesAgo(10),
      endedAt: minutesAgo(1),
      // Ignored: the server counts the set's cards itself.
      cardCount: 99,
    });

    expect(res.status).toBe(201);
    expect(res.body.data.data.cardCount).toBe(4);
    expect(await savedSessions()).toEqual([
      { userId: ana.id, setId, cardCount: 4 },
    ]);
  });

  it.each([
    [
      "ends before it starts",
      { startedAt: minutesAgo(1), endedAt: minutesAgo(10) },
    ],
    [
      "ends in the future",
      { startedAt: minutesAgo(1), endedAt: minutesAgo(-10) },
    ],
    ["has no dates", {}],
    [
      "has a date that isn't one",
      { startedAt: "soon", endedAt: minutesAgo(1) },
    ],
  ])("refuses a session that %s", async (_, body) => {
    const { url } = await publishedSet(2);
    const ana = await loggedIn("student");

    expect((await saveSession(url, ana.cookie, body)).status).toBe(400);
    expect(await savedSessions()).toEqual([]);
  });

  it("refuses a draft set (404) and a set with no cards (400)", async () => {
    const { url, setId } = await publishedSet(0);
    const ana = await loggedIn("student");
    const times = { startedAt: minutesAgo(10), endedAt: minutesAgo(1) };

    expect((await saveSession(url, ana.cookie, times)).status).toBe(400);

    await pool.query(
      "INSERT INTO flashcards (set_id, question, answer) VALUES ($1, 'Q?', 'A.')",
      [setId],
    );
    await pool.query("UPDATE sets SET status = 'draft' WHERE id = $1", [setId]);
    expect((await saveSession(url, ana.cookie, times)).status).toBe(404);

    expect(await savedSessions()).toEqual([]);
  });
});
