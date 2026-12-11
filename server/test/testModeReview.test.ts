import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../app.ts";
import { pool } from "../config/db.ts";
import { resetDatabase } from "./db.ts";
import { loggedIn, publishedSet } from "./helpers.ts";

// Phase 10 review: cases where a mistake could corrupt scores or history.
// Score per question: 4 = 100%, 3 = 80%, 2 = 60%, 1 = 40%, expired = 0%.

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

function getList(url: string, cookie: string) {
  return request(app).get(`${url}/test-sessions`).set("Cookie", cookie);
}

async function count(table: string) {
  const { rows } = await pool.query<{ n: number }>(
    `SELECT COUNT(*)::int AS n FROM ${table}`,
  );
  return rows[0].n;
}

// A second published set, "other", in the same subject, with one card.
async function otherSet(firstSetId: string) {
  const set = await pool.query<{ id: string }>(
    `INSERT INTO sets (subject_id, name, slug, description, status)
     SELECT subject_id, 'Other', 'other', 'About it.', 'published'
     FROM sets WHERE id = $1
     RETURNING id`,
    [firstSetId],
  );
  const card = await pool.query<{ id: string }>(
    `INSERT INTO flashcards (set_id, question, answer)
     VALUES ($1, 'Other?', 'Other.') RETURNING id`,
    [set.rows[0].id],
  );
  return {
    setId: set.rows[0].id,
    cardId: card.rows[0].id,
    url: "/api/v1/subjects/javascript/sets/other",
  };
}

type Listed = { id: string; score: number; change: number | null };

// ---- Retries -----------------------------------------------------------------

describe("retrying a save", () => {
  it("keeps the first save's answers when a retry with the same start sends different ones", async () => {
    const { url, setId } = await publishedSet(2);
    const [a, b] = await cardIds(setId);
    const ana = await loggedIn("student");
    const first = testBody([
      { cardId: a, grade: 4 },
      { cardId: b, grade: 4 },
    ]);
    const changed = {
      ...first,
      responses: [
        { cardId: a, grade: 1, expired: true, clockMs: 30_000 },
        { cardId: b, grade: 1, expired: false, clockMs: 1000 },
      ],
    };

    const saved = await saveTest(url, ana.cookie, first);
    const retry = await saveTest(url, ana.cookie, changed);

    expect(retry.status).toBe(201);
    expect(retry.body.data.data).toEqual(saved.body.data.data);
    expect(retry.body.data.data.score).toBe(100);
    expect(await count("test_sessions")).toBe(1);
    expect(await count("test_responses")).toBe(2);
  });

  it("treats a start time sent as milliseconds as the same test as its ISO text", async () => {
    const { url, setId } = await publishedSet(1);
    const [a] = await cardIds(setId);
    const ana = await loggedIn("student");
    const body = testBody([{ cardId: a, grade: 3 }]);

    const saved = await saveTest(url, ana.cookie, body);
    const retry = await saveTest(url, ana.cookie, {
      ...body,
      startedAt: new Date(body.startedAt).getTime(),
      endedAt: new Date(body.endedAt).getTime(),
    });

    expect(saved.status).toBe(201);
    expect(retry.status).toBe(201);
    expect(retry.body.data.data.id).toBe(saved.body.data.data.id);
    expect(await count("test_sessions")).toBe(1);
  });

  it("saves nothing on another set when the start time matches a saved test, and leaves that test alone", async () => {
    const { url, setId } = await publishedSet(1);
    const [a] = await cardIds(setId);
    const other = await otherSet(setId);
    const ana = await loggedIn("student");
    const body = testBody([{ cardId: a, grade: 4 }]);

    await saveTest(url, ana.cookie, body);
    const clash = await saveTest(url.replace("basics", "other"), ana.cookie, {
      ...body,
      responses: [
        { cardId: other.cardId, grade: 1, expired: false, clockMs: 0 },
      ],
    });

    expect(clash.status).toBe(409);
    expect(await count("test_sessions")).toBe(1);
    expect(await count("test_responses")).toBe(1);
    expect((await getList(other.url, ana.cookie)).body.data.data).toEqual([]);
    const basics = await getList(url, ana.cookie);
    expect(basics.body.data.data.map((t: Listed) => t.score)).toEqual([100]);
  });
});

// ---- What gets saved -----------------------------------------------------------

describe("the answers a test saves", () => {
  it("leaves out a card deleted during the test and scores the rest", async () => {
    const { url, setId } = await publishedSet(3);
    const [a, b, c] = await cardIds(setId);
    const ana = await loggedIn("student");
    await pool.query("DELETE FROM flashcards WHERE id = $1", [b]);

    const res = await saveTest(
      url,
      ana.cookie,
      testBody([
        { cardId: a, grade: 4 },
        { cardId: b, grade: 1 },
        { cardId: c, grade: 2 },
      ]),
    );

    expect(res.status).toBe(201);
    const test = res.body.data.data;
    expect(test.responses.map((r: Answer) => r.cardId)).toEqual([a, c]);
    expect(test.questionCount).toBe(2);
    expect(test.score).toBe(80); // (100 + 60) / 2
  });

  it("accepts 30 answers and the shortest and longest timers", async () => {
    const { url, setId } = await publishedSet(30);
    const ids = await cardIds(setId);
    const ana = await loggedIn("student");
    const answers = ids.map((cardId) => ({ cardId, grade: 3 }));

    const short = await saveTest(
      url,
      ana.cookie,
      testBody(answers, 20, { timerSeconds: 10 }),
    );
    const long = await saveTest(
      url,
      ana.cookie,
      testBody(answers, 10, { timerSeconds: 300 }),
    );

    expect(short.status).toBe(201);
    expect(short.body.data.data.questionCount).toBe(30);
    expect(long.status).toBe(201);
    expect(await count("test_responses")).toBe(60);
  });

  it("refuses more than 30 answers, saving nothing", async () => {
    const { url, setId } = await publishedSet(30);
    const ids = await cardIds(setId);
    const ana = await loggedIn("student");
    const answers = [...ids, "999"].map((cardId) => ({ cardId, grade: 3 }));

    const res = await saveTest(url, ana.cookie, testBody(answers));
    expect(res.status).toBe(400);
    expect(await count("test_sessions")).toBe(0);
  });

  it.each([
    ["a card id sent as a number", (id: string) => Number(id)],
    ["a missing card id", () => undefined],
  ])("refuses %s, saving nothing", async (_, toCardId) => {
    const { url, setId } = await publishedSet(1);
    const [a] = await cardIds(setId);
    const ana = await loggedIn("student");
    const body = {
      ...testBody([]),
      responses: [
        { cardId: toCardId(a), grade: 4, expired: false, clockMs: 0 },
      ],
    };

    expect((await saveTest(url, ana.cookie, body)).status).toBe(400);
    expect(await count("test_sessions")).toBe(0);
  });

  it("refuses a test whose only card id isn't a number", async () => {
    await publishedSet(1);
    const ana = await loggedIn("student");
    const res = await saveTest(
      "/api/v1/subjects/javascript/sets/basics",
      ana.cookie,
      testBody([{ cardId: "abc", grade: 4 }]),
    );
    expect(res.status).toBe(400);
    expect(await count("test_sessions")).toBe(0);
  });
});

// ---- History -------------------------------------------------------------------

describe("history and the track record", () => {
  it("works out each change only from the same student's tests on the same set", async () => {
    const { url, setId } = await publishedSet(1);
    const [a] = await cardIds(setId);
    const other = await otherSet(setId);
    const ana = await loggedIn("student");
    const ben = await loggedIn("student");

    // Oldest first, interleaved: Ana on Basics (60), Ana on Other (100),
    // Ben on Basics (40), Ana on Basics (80).
    await saveTest(url, ana.cookie, testBody([{ cardId: a, grade: 2 }], 60));
    await saveTest(
      other.url,
      ana.cookie,
      testBody([{ cardId: other.cardId, grade: 4 }], 50),
    );
    await saveTest(url, ben.cookie, testBody([{ cardId: a, grade: 1 }], 40));
    await saveTest(url, ana.cookie, testBody([{ cardId: a, grade: 3 }], 30));

    const anaBasics = await getList(url, ana.cookie);
    expect(
      anaBasics.body.data.data.map((t: Listed) => [t.score, t.change]),
    ).toEqual([
      [80, 20],
      [60, null],
    ]);
    const benBasics = await getList(url, ben.cookie);
    expect(
      benBasics.body.data.data.map((t: Listed) => [t.score, t.change]),
    ).toEqual([[40, null]]);
    const anaOther = await getList(other.url, ana.cookie);
    expect(
      anaOther.body.data.data.map((t: Listed) => [t.score, t.change]),
    ).toEqual([[100, null]]);
  });

  it("shows the same score and change in the save reply, the list and the single test", async () => {
    const { url, setId } = await publishedSet(3);
    const [a, b, c] = await cardIds(setId);
    const ana = await loggedIn("student");

    await saveTest(
      url,
      ana.cookie,
      testBody(
        [
          { cardId: a, grade: 1 },
          { cardId: b, grade: 1 },
          { cardId: c, grade: 1 },
        ],
        30,
      ),
    );
    const saved = await saveTest(
      url,
      ana.cookie,
      testBody(
        [
          { cardId: a, grade: 4 },
          { cardId: b, grade: 3 },
          { cardId: c, grade: 1, expired: true, clockMs: 30_000 },
        ],
        10,
      ),
    );
    const posted = saved.body.data.data;
    expect(posted).toMatchObject({ score: 60, change: 20 }); // (100+80+0)/3, up from 40

    const listed = (await getList(url, ana.cookie)).body.data.data[0];
    const single = (
      await request(app)
        .get(`${url}/test-sessions/${posted.id}`)
        .set("Cookie", ana.cookie)
    ).body.data.data;

    const summary = ({ responses: _, ...rest }: Record<string, unknown>) =>
      rest;
    expect(listed).toEqual(summary(posted));
    expect(single).toEqual(posted);
  });

  it("gives the fastest and slowest total clock, latest and rounded average", async () => {
    const { url, setId } = await publishedSet(2);
    const [a, b] = await cardIds(setId);
    const ana = await loggedIn("student");
    // Oldest first: 100% in 7s, 60% in 40s, 100% in 3.5s.
    const tests = [
      { grades: [4, 4], clocks: [3000, 4000], start: 60 },
      { grades: [2, 2], clocks: [20_000, 20_000], start: 40 },
      { grades: [4, 4], clocks: [1500, 2000], start: 20 },
    ];
    for (const t of tests) {
      await saveTest(
        url,
        ana.cookie,
        testBody(
          [
            { cardId: a, grade: t.grades[0], clockMs: t.clocks[0] },
            { cardId: b, grade: t.grades[1], clockMs: t.clocks[1] },
          ],
          t.start,
        ),
      );
    }

    const res = await request(app)
      .get(`${url}/track-record`)
      .set("Cookie", ana.cookie);
    expect(res.body.data.data).toMatchObject({
      attempts: 3,
      latest: 100,
      average: 87, // 86.67
      best: 100,
      lowest: 60,
      fastestMs: 3500,
      slowestMs: 40_000,
    });
    expect(new Date(res.body.data.data.lastTakenAt).getTime()).toBeCloseTo(
      Date.now() - 15 * 60_000,
      -4, // within about 5 seconds
    );
  });

  it("keeps a test, its names and answers when its set is deleted", async () => {
    const { url, setId } = await publishedSet(1);
    const [a] = await cardIds(setId);
    const ana = await loggedIn("student");
    await saveTest(url, ana.cookie, testBody([{ cardId: a, grade: 3 }]));

    await pool.query("DELETE FROM sets WHERE id = $1", [setId]);

    const { rows } = await pool.query(
      `SELECT set_id AS "setId", subject_name AS "subjectName",
              set_name AS "setName", score
       FROM test_scores WHERE user_id = $1`,
      [ana.id],
    );
    expect(rows).toEqual([
      { setId: null, subjectName: "JavaScript", setName: "Basics", score: 80 },
    ]);
    expect(await count("test_responses")).toBe(1);
  });
});
