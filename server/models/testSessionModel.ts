import { pool } from "../config/db.ts";

// The queries about finished tests. A student only ever sees their own, so
// every query takes their id.

// One test in a set's history.
export interface Test {
  id: string;
  endedAt: Date;
  score: number;
  // Points up or down from the test before it. Null for the first one.
  change: number | null;
  expiredCount: number;
  questionCount: number;
  clockMs: number;
}

export interface TestResponse {
  cardId: string | null; // null if the card was deleted
  question: string;
  answer: string;
  grade: number;
  expired: boolean;
  clockMs: number;
}

// A student's tests on one set. LAG looks at the row before, so
// score - LAG(score) is the change since the previous test.
const SELECT_TESTS = `
  SELECT id,
         ended_at AS "endedAt",
         score,
         score - LAG(score) OVER (ORDER BY ended_at, id) AS change,
         expired_count AS "expiredCount",
         question_count AS "questionCount",
         clock_ms AS "clockMs"
  FROM test_scores
  WHERE user_id = $1 AND set_id = $2
`;

// ---- Reading ----------------------------------------------------------

export async function countTests(
  userId: string,
  setId: string,
): Promise<number> {
  const { rows } = await pool.query<{ count: number }>(
    `SELECT COUNT(*)::int AS count
     FROM test_sessions
     WHERE user_id = $1 AND set_id = $2`,
    [userId, setId],
  );
  return rows[0].count;
}

// One page of a student's tests on a set, newest first.
export async function getTests(
  userId: string,
  setId: string,
  { limit, offset }: { limit: number; offset: number },
): Promise<Test[]> {
  const { rows } = await pool.query<Test>(
    `${SELECT_TESTS}
     ORDER BY ended_at DESC, id DESC
     LIMIT $3 OFFSET $4`,
    [userId, setId, limit, offset],
  );
  return rows;
}

// One test. The inner query gets all of them, because each one's change
// depends on the one before.
export async function getTest(
  userId: string,
  setId: string,
  id: string,
): Promise<Test | undefined> {
  const { rows } = await pool.query<Test>(
    `SELECT * FROM (${SELECT_TESTS}) AS tests WHERE id = $3`,
    [userId, setId, id],
  );
  return rows[0];
}

// A test's answers, in the order they were asked.
export async function getResponses(testId: string): Promise<TestResponse[]> {
  const { rows } = await pool.query<TestResponse>(
    `SELECT card_id AS "cardId",
            question,
            answer,
            grade,
            expired,
            clock_ms AS "clockMs"
     FROM test_responses
     WHERE test_session_id = $1
     ORDER BY question_number`,
    [testId],
  );
  return rows;
}

// A student's overall record on a set. ARRAY_AGG collects the scores into
// an array, newest first, and [1] takes the first (SQL counts from 1).
export async function getTrackRecord(userId: string, setId: string) {
  const { rows } = await pool.query(
    `SELECT COUNT(*)::int AS attempts,
            MAX(ended_at) AS "lastTakenAt",
            (ARRAY_AGG(score ORDER BY ended_at DESC, id DESC))[1] AS latest,
            ROUND(AVG(score))::int AS average,
            MAX(score) AS best,
            MIN(score) AS lowest,
            MIN(clock_ms) AS "fastestMs",
            MAX(clock_ms) AS "slowestMs"
     FROM test_scores
     WHERE user_id = $1 AND set_id = $2`,
    [userId, setId],
  );
  return rows[0].attempts > 0 ? rows[0] : null;
}

// ---- Saving -----------------------------------------------------------

interface NewTest {
  userId: string;
  setId: string;
  subjectName: string;
  setName: string;
  timerSeconds: number;
  startedAt: Date;
  endedAt: Date;
  responses: (TestResponse & { cardId: string })[];
}

// Saves a test and its answers in one transaction, so a test can't be saved
// without them. Returns the test's id and set. If it was already saved (the
// student retried because the first reply never arrived), it isn't saved
// again, and the saved one's id and set come back instead.
export async function createTest(
  test: NewTest,
): Promise<{ id: string; setId: string | null }> {
  // A transaction has to use one connection for all its queries.
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const { rows } = await client.query<{ id: string }>(
      `INSERT INTO test_sessions
         (user_id, set_id, subject_name, set_name, timer_seconds,
          started_at, ended_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (user_id, started_at) DO NOTHING
       RETURNING id`,
      [
        test.userId,
        test.setId,
        test.subjectName,
        test.setName,
        test.timerSeconds,
        test.startedAt,
        test.endedAt,
      ],
    );
    // No row came back, so this test is already saved.
    if (rows.length === 0) {
      const saved = await client.query<{ id: string; setId: string | null }>(
        `SELECT id, set_id AS "setId"
         FROM test_sessions
         WHERE user_id = $1 AND started_at = $2`,
        [test.userId, test.startedAt],
      );
      await client.query("COMMIT");
      return saved.rows[0];
    }
    const testId = rows[0].id;

    for (const [index, response] of test.responses.entries()) {
      await client.query(
        `INSERT INTO test_responses
           (test_session_id, question_number, card_id, question, answer,
            grade, expired, clock_ms)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          testId,
          index + 1,
          response.cardId,
          response.question,
          response.answer,
          response.grade,
          response.expired,
          response.clockMs,
        ],
      );
    }

    await client.query("COMMIT");
    return { id: testId, setId: test.setId };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release(); // gives the connection back to the pool
  }
}
