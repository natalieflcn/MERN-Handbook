import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../app.ts";
import { pool } from "../config/db.ts";
import { resetDatabase } from "./db.ts";
import { loggedIn, publishedSet } from "./helpers.ts";

// Phase 10: saving finished tests, their scores, and no duplicates.
// Score per question: 4 = 100%, 3 = 80%, 2 = 60%, 1 = 40%, expired = 0%;
// a test's score is the mean, rounded to a whole percent.

beforeEach(resetDatabase);

const minutesAgo = (n: number) =>
  new Date(Date.now() - n * 60_000).toISOString();

async function cardIds(setId: string) {
  const { rows } = await pool.query<{ id: string }>(
    "SELECT id FROM flashcards WHERE set_id = $1 ORDER BY id",
    [setId],
  );
  return rows.map((row) => row.id);
}

type Answer = {
  cardId: string;
  grade: number;
  expired?: boolean;
  clockMs?: number;
};

// A finished test's body, as the frontend sends it.
function testBody(answers: Answer[], startedMinutesAgo = 10, extra = {}) {
  return {
    timerSeconds: 30,
    startedAt: minutesAgo(startedMinutesAgo),
    endedAt: minutesAgo(startedMinutesAgo - 5),
    responses: answers.map((a) => ({
      cardId: a.cardId,
      grade: a.grade,
      expired: a.expired ?? false,
      clockMs: a.clockMs ?? 5000,
    })),
    ...extra,
  };
}

function saveTest(url: string, cookie: string, body: object) {
  return request(app)
    .post(`${url}/test-sessions`)
    .set("Cookie", cookie)
    .send(body);
}

async function count(table: string) {
  const { rows } = await pool.query<{ n: number }>(
    `SELECT COUNT(*)::int AS n FROM ${table}`,
  );
  return rows[0].n;
}

// ---- Saving a test ----------------------------------------------------------

describe("POST /test-sessions", () => {
  it("saves the test with a copy of each question and answer, in order", async () => {
    const { url, setId } = await publishedSet(3);
    const [a, b, c] = await cardIds(setId);
    const ana = await loggedIn("student");

    // Asked in the order c, a, b.
    const res = await saveTest(
      url,
      ana.cookie,
      testBody([
        { cardId: c, grade: 4 },
        { cardId: a, grade: 2 },
        { cardId: b, grade: 1, expired: true, clockMs: 30_000 },
      ]),
    );

    expect(res.status).toBe(201);
    const test = res.body.data.data;
    expect(test.questionCount).toBe(3);
    expect(test.expiredCount).toBe(1);
    expect(test.responses).toEqual([
      {
        cardId: c,
        question: "Question 3?",
        answer: "Answer 3.",
        grade: 4,
        expired: false,
        clockMs: 5000,
      },
      {
        cardId: a,
        question: "Question 1?",
        answer: "Answer 1.",
        grade: 2,
        expired: false,
        clockMs: 5000,
      },
      {
        cardId: b,
        question: "Question 2?",
        answer: "Answer 2.",
        grade: 1,
        expired: true,
        clockMs: 30_000,
      },
    ]);

    const { rows } = await pool.query(
      `SELECT user_id AS "userId", subject_name AS "subjectName", set_name AS "setName"
       FROM test_sessions`,
    );
    expect(rows).toEqual([
      { userId: ana.id, subjectName: "JavaScript", setName: "Basics" },
    ]);
  });

  it.each([
    ["one of each grade", [4, 3, 2, 1], 70],
    ["all 4s", [4, 4, 4], 100],
    ["a mean that rounds down", [4, 4, 3], 93], // 93.33
    ["a mean that rounds up", [4, 3, 3], 87], // 86.67
    ["an expired question", [4, "expired"], 50], // (100 + 0) / 2
    ["only expired questions", ["expired", "expired"], 0],
  ] as const)("scores %s as %i%%", async (_, grades, score) => {
    const { url, setId } = await publishedSet(grades.length);
    const ids = await cardIds(setId);
    const ana = await loggedIn("student");
    const answers = grades.map((grade, i) =>
      grade === "expired"
        ? { cardId: ids[i], grade: 1, expired: true }
        : { cardId: ids[i], grade },
    );

    const res = await saveTest(url, ana.cookie, testBody(answers));
    expect(res.status).toBe(201);
    expect(res.body.data.data.score).toBe(score);
  });

  it("ignores the question and answer the request sends", async () => {
    const { url, setId } = await publishedSet(1);
    const [a] = await cardIds(setId);
    const ana = await loggedIn("student");
    const body = testBody([{ cardId: a, grade: 4 }]);
    Object.assign(body.responses[0], {
      question: "Made up?",
      answer: "Made up.",
    });

    const res = await saveTest(url, ana.cookie, body);
    expect(res.status).toBe(201);
    expect(res.body.data.data.responses[0]).toMatchObject({
      question: "Question 1?",
      answer: "Answer 1.",
    });
  });

  it("caps a timer that ran over at the full time", async () => {
    const { url, setId } = await publishedSet(1);
    const [a] = await cardIds(setId);
    const ana = await loggedIn("student");

    const res = await saveTest(
      url,
      ana.cookie,
      testBody([{ cardId: a, grade: 1, expired: true, clockMs: 30_250 }]),
    );
    expect(res.body.data.data.responses[0].clockMs).toBe(30_000);
  });

  it("stores the full timer for an expired answer, whatever was sent", async () => {
    const { url, setId } = await publishedSet(1);
    const [a] = await cardIds(setId);
    const ana = await loggedIn("student");

    const res = await saveTest(
      url,
      ana.cookie,
      testBody([{ cardId: a, grade: 1, expired: true, clockMs: 5000 }]),
    );
    expect(res.body.data.data.responses[0].clockMs).toBe(30_000);
  });

  it("leaves out cards from other sets, and refuses a test with only those", async () => {
    const { url, setId } = await publishedSet(1);
    const [a] = await cardIds(setId);
    const ana = await loggedIn("student");
    // A card in another set of the same subject.
    const other = await pool.query<{ id: string }>(
      `WITH s AS (
         INSERT INTO sets (subject_id, name, slug, description, status)
         SELECT subject_id, 'Other', 'other', 'About it.', 'published' FROM sets WHERE id = $1
         RETURNING id
       )
       INSERT INTO flashcards (set_id, question, answer)
       SELECT id, 'Other?', 'Other.' FROM s
       RETURNING id`,
      [setId],
    );
    const otherCard = other.rows[0].id;

    const mixed = await saveTest(
      url,
      ana.cookie,
      testBody([
        { cardId: a, grade: 4 },
        { cardId: otherCard, grade: 1 },
      ]),
    );
    expect(mixed.status).toBe(201);
    expect(mixed.body.data.data.responses.map((r: Answer) => r.cardId)).toEqual(
      [a],
    );

    const onlyOther = await saveTest(
      url,
      ana.cookie,
      testBody([{ cardId: otherCard, grade: 4 }], 30),
    );
    expect(onlyOther.status).toBe(400);
    expect(await count("test_sessions")).toBe(1);
  });

  it.each([
    ["a timer under 10 seconds", { timerSeconds: 9 }],
    ["a timer over 300 seconds", { timerSeconds: 301 }],
    ["a timer that isn't whole", { timerSeconds: 30.5 }],
    ["no answers", { responses: [] }],
    [
      "a grade of 5",
      { responses: [{ cardId: "1", grade: 5, expired: false, clockMs: 0 }] },
    ],
    [
      "a grade of 0",
      { responses: [{ cardId: "1", grade: 0, expired: false, clockMs: 0 }] },
    ],
    [
      "an expired answer graded 3",
      { responses: [{ cardId: "1", grade: 3, expired: true, clockMs: 0 }] },
    ],
    [
      "a negative clock",
      { responses: [{ cardId: "1", grade: 3, expired: false, clockMs: -1 }] },
    ],
    [
      "the same card twice",
      {
        responses: [
          { cardId: "1", grade: 3, expired: false, clockMs: 0 },
          { cardId: "1", grade: 4, expired: false, clockMs: 0 },
        ],
      },
    ],
    [
      "an end before the start",
      { startedAt: minutesAgo(1), endedAt: minutesAgo(5) },
    ],
  ])("refuses %s, saving nothing", async (_, change) => {
    const { url } = await publishedSet(1);
    const ana = await loggedIn("student");
    // Card ids start at 1 in each test (resetDatabase restarts them).
    const body = { ...testBody([{ cardId: "1", grade: 4 }]), ...change };

    expect((await saveTest(url, ana.cookie, body)).status).toBe(400);
    expect(await count("test_sessions")).toBe(0);
    expect(await count("test_responses")).toBe(0);
  });

  it("refuses a draft set", async () => {
    const { url, setId } = await publishedSet(1);
    const [a] = await cardIds(setId);
    const ana = await loggedIn("student");
    await pool.query("UPDATE sets SET status = 'draft' WHERE id = $1", [setId]);

    const res = await saveTest(
      url,
      ana.cookie,
      testBody([{ cardId: a, grade: 4 }]),
    );
    expect(res.status).toBe(404);
    expect(await count("test_sessions")).toBe(0);
  });
});

// ---- No duplicates ----------------------------------------------------------

describe("saving the same test twice", () => {
  it("returns the saved test instead of saving a copy", async () => {
    const { url, setId } = await publishedSet(2);
    const [a, b] = await cardIds(setId);
    const ana = await loggedIn("student");
    const body = testBody([
      { cardId: a, grade: 4 },
      { cardId: b, grade: 2 },
    ]);

    const first = await saveTest(url, ana.cookie, body);
    const retry = await saveTest(url, ana.cookie, body);

    expect(retry.status).toBe(201);
    expect(retry.body.data.data.id).toBe(first.body.data.data.id);
    expect(await count("test_sessions")).toBe(1);
    expect(await count("test_responses")).toBe(2);
  });

  it("saves one test when both saves arrive at once", async () => {
    const { url, setId } = await publishedSet(2);
    const [a, b] = await cardIds(setId);
    const ana = await loggedIn("student");
    const body = testBody([
      { cardId: a, grade: 4 },
      { cardId: b, grade: 2 },
    ]);

    const [one, two] = await Promise.all([
      saveTest(url, ana.cookie, body),
      saveTest(url, ana.cookie, body),
    ]);

    expect([one.status, two.status]).toEqual([201, 201]);
    expect(one.body.data.data.id).toBe(two.body.data.data.id);
    expect(await count("test_sessions")).toBe(1);
    expect(await count("test_responses")).toBe(2);
  });

  it("still saves a different test, or another student's at the same moment", async () => {
    const { url, setId } = await publishedSet(1);
    const [a] = await cardIds(setId);
    const ana = await loggedIn("student");
    const ben = await loggedIn("student");
    const body = testBody([{ cardId: a, grade: 4 }], 10);

    await saveTest(url, ana.cookie, body);
    await saveTest(url, ben.cookie, body);
    await saveTest(url, ana.cookie, testBody([{ cardId: a, grade: 3 }], 20));

    expect(await count("test_sessions")).toBe(3);
  });
});

// ---- History and the track record ---------------------------------------------

describe("a student's history on a set", () => {
  async function takeTests(grades: number[]) {
    const { url, setId } = await publishedSet(1);
    const [a] = await cardIds(setId);
    const ana = await loggedIn("student");
    // Oldest first, a few minutes apart.
    for (const [i, grade] of grades.entries()) {
      await saveTest(
        url,
        ana.cookie,
        testBody([{ cardId: a, grade }], 100 - i * 6),
      );
    }
    return { url, setId, cardId: a, ana };
  }

  it("lists tests newest first, with the change from the one before", async () => {
    const { url, ana } = await takeTests([2, 4, 3]); // 60, 100, 80

    const res = await request(app)
      .get(`${url}/test-sessions`)
      .set("Cookie", ana.cookie);
    expect(
      res.body.data.data.map((t: { score: number; change: number | null }) => [
        t.score,
        t.change,
      ]),
    ).toEqual([
      [80, -20],
      [100, 40],
      [60, null],
    ]);
  });

  it("pages the history 10 at a time", async () => {
    const { url, ana } = await takeTests(Array(11).fill(4));

    const page1 = await request(app)
      .get(`${url}/test-sessions`)
      .set("Cookie", ana.cookie);
    const page2 = await request(app)
      .get(`${url}/test-sessions?page=2`)
      .set("Cookie", ana.cookie);
    expect(page1.body.data.data).toHaveLength(10);
    expect(page2.body.data.data).toHaveLength(1);
    expect(page1.body.pagination).toEqual({
      page: 1,
      pageCount: 2,
      pageSize: 10,
      total: 11,
    });
    // Ids follow the save order, so page 1 is the 10 newest and page 2 the
    // first test taken.
    const ids = (page: request.Response) =>
      page.body.data.data.map((t: { id: string }) => Number(t.id));
    expect(ids(page1)).toEqual([11, 10, 9, 8, 7, 6, 5, 4, 3, 2]);
    expect(ids(page2)).toEqual([1]);
  });

  it("sums up the track record, and has none before the first test", async () => {
    const { url, setId } = await publishedSet(1);
    const ben = await loggedIn("student");
    const none = await request(app)
      .get(`${url}/track-record`)
      .set("Cookie", ben.cookie);
    expect(none.body.data.data).toBeNull();

    await pool.query(
      "DELETE FROM subjects WHERE id IN (SELECT subject_id FROM sets WHERE id = $1)",
      [setId],
    );
    const { url: url2, ana } = await takeTests([2, 4, 3]); // 60, 100, 80
    const res = await request(app)
      .get(`${url2}/track-record`)
      .set("Cookie", ana.cookie);
    expect(res.body.data.data).toMatchObject({
      attempts: 3,
      latest: 80,
      average: 80,
      best: 100,
      lowest: 60,
    });
  });

  it("keeps the questions as they were when the card is edited or deleted", async () => {
    const { url, cardId, ana } = await takeTests([4]);
    await pool.query(
      "UPDATE flashcards SET question = 'Edited?' WHERE id = $1",
      [cardId],
    );

    const list = await request(app)
      .get(`${url}/test-sessions`)
      .set("Cookie", ana.cookie);
    const testId = list.body.data.data[0].id;
    const getTest = () =>
      request(app)
        .get(`${url}/test-sessions/${testId}`)
        .set("Cookie", ana.cookie);

    expect((await getTest()).body.data.data.responses[0]).toMatchObject({
      cardId,
      question: "Question 1?",
    });

    await pool.query("DELETE FROM flashcards WHERE id = $1", [cardId]);
    expect((await getTest()).body.data.data.responses[0]).toMatchObject({
      cardId: null,
      question: "Question 1?",
    });
  });
});
