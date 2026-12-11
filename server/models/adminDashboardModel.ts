import { pool } from "../config/db.ts";

// The queries behind the admin Dashboard: the whole platform's numbers.

const TOP_ROWS = 10;
const ACTIVE_DAYS = 7;
// A set needs this many students' scores to count as one they struggle with.
const MIN_STUDENTS_FOR_STRUGGLING = 3;
// A little more than the 26 weeks on the calendars.
const CALENDAR_DAYS = 190;

// Each student with their activity. GREATEST picks the later date.
const STUDENTS = `
  SELECT users.id,
         users.name,
         users.email,
         users.created_at AS "joinedAt",
         (SELECT COUNT(*)::int FROM test_sessions
          WHERE user_id = users.id) AS "testsTaken",
         (SELECT COUNT(*)::int FROM study_sessions
          WHERE user_id = users.id) AS "studySessions",
         GREATEST(
           (SELECT MAX(ended_at) FROM test_sessions WHERE user_id = users.id),
           (SELECT MAX(ended_at) FROM study_sessions WHERE user_id = users.id)
         ) AS "lastActiveAt"
  FROM users
  WHERE users.role = 'student'
`;

// Each set with its activity.
const SETS = `
  SELECT sets.id AS "setId",
         sets.slug AS "setSlug",
         sets.name,
         subjects.slug AS "subjectSlug",
         subjects.name AS "subjectName",
         (SELECT COUNT(*)::int FROM test_sessions
          WHERE set_id = sets.id) AS "testsTaken",
         (SELECT COUNT(*)::int FROM study_sessions
          WHERE set_id = sets.id) AS "studySessions",
         (SELECT COUNT(*)::int FROM latest_scores
          WHERE set_id = sets.id) AS "studentsTested",
         (SELECT ROUND(AVG(score))::int FROM latest_scores
          WHERE set_id = sets.id) AS "averageScore"
  FROM sets
  JOIN subjects ON subjects.id = sets.subject_id
`;

// The numbers in the tiles at the top.
export async function getOverview() {
  const { rows } = await pool.query(
    `SELECT (SELECT ROUND(AVG(score))::int FROM latest_scores)
              AS "platformAverage",
            COUNT(*)::int AS students,
            COUNT(*) FILTER (
              WHERE "lastActiveAt" >= now() - make_interval(days => $1)
            )::int AS "activeStudents",
            COUNT(*) FILTER (
              WHERE "joinedAt" >= now() - make_interval(days => $1)
            )::int AS "newStudents",
            (SELECT COUNT(*)::int FROM test_sessions) AS "testsTaken",
            (SELECT COUNT(*)::int FROM study_sessions) AS "studySessions",
            (SELECT COUNT(*)::int FROM test_responses) AS "questionsAnswered",
            (SELECT COUNT(*)::int FROM flashcards) AS "cardsCreated"
     FROM (${STUDENTS}) AS students`,
    [ACTIVE_DAYS],
  );
  return rows[0];
}

export async function getNewestStudents() {
  const { rows } = await pool.query(
    `${STUDENTS} ORDER BY "joinedAt" DESC LIMIT $1`,
    [TOP_ROWS],
  );
  return rows;
}

// Students with the most tests and study sessions. Putting the query in
// FROM lets ORDER BY add its columns together.
export async function getMostActiveStudents() {
  const { rows } = await pool.query(
    `SELECT *
     FROM (${STUDENTS}) AS students
     WHERE "testsTaken" + "studySessions" > 0
     ORDER BY "testsTaken" + "studySessions" DESC, "lastActiveAt" DESC
     LIMIT $1`,
    [TOP_ROWS],
  );
  return rows;
}

// Sets with the most tests and study sessions.
export async function getPopularSets() {
  const { rows } = await pool.query(
    `SELECT *
     FROM (${SETS}) AS sets
     WHERE "testsTaken" + "studySessions" > 0
     ORDER BY "testsTaken" + "studySessions" DESC, name
     LIMIT $1`,
    [TOP_ROWS],
  );
  return rows;
}

// Sets with the lowest average score.
export async function getStrugglingSets() {
  const { rows } = await pool.query(
    `SELECT *
     FROM (${SETS}) AS sets
     WHERE "studentsTested" >= $1
     ORDER BY "averageScore", "studentsTested" DESC
     LIMIT $2`,
    [MIN_STUDENTS_FOR_STRUGGLING, TOP_ROWS],
  );
  return rows;
}

// Cards most often graded 1 in tests, by percentage. Expired questions are
// graded 1, so they count too.
export async function getMostMissedCards() {
  const { rows } = await pool.query(
    `SELECT flashcards.id AS "cardId",
            flashcards.question,
            sets.slug AS "setSlug",
            sets.name AS "setName",
            subjects.slug AS "subjectSlug",
            subjects.name AS "subjectName",
            COUNT(*)::int AS answers,
            COUNT(*) FILTER (WHERE test_responses.grade = 1)::int AS misses
     FROM flashcards
     JOIN test_responses ON test_responses.card_id = flashcards.id
     JOIN sets ON sets.id = flashcards.set_id
     JOIN subjects ON subjects.id = sets.subject_id
     GROUP BY flashcards.id, sets.id, subjects.id
     ORDER BY ROUND(AVG(CASE WHEN test_responses.grade = 1 THEN 100 ELSE 0 END))
                DESC,
              COUNT(*) DESC
     LIMIT $1`,
    [TOP_ROWS],
  );
  return rows;
}

// Every admin, the most cards first.
export async function getCardsByAdmin() {
  const { rows } = await pool.query(
    `SELECT users.id,
            users.name,
            users.email,
            users.created_at AS "joinedAt",
            COUNT(flashcards.id)::int AS "cardsCreated"
     FROM users
     LEFT JOIN flashcards ON flashcards.created_by = users.id
     WHERE users.role = 'admin'
     GROUP BY users.id
     ORDER BY "cardsCreated" DESC, users.id`,
  );
  return rows;
}

// When each recent test and study session ended, for the calendars.
export async function getActivityTimes() {
  const [tests, study] = await Promise.all([
    pool.query<{ endedAt: Date }>(
      `SELECT ended_at AS "endedAt" FROM test_sessions
       WHERE ended_at >= now() - make_interval(days => $1)
       ORDER BY ended_at`,
      [CALENDAR_DAYS],
    ),
    pool.query<{ endedAt: Date }>(
      `SELECT ended_at AS "endedAt" FROM study_sessions
       WHERE ended_at >= now() - make_interval(days => $1)
       ORDER BY ended_at`,
      [CALENDAR_DAYS],
    ),
  ]);
  return {
    testTimes: tests.rows.map((row) => row.endedAt),
    studyTimes: study.rows.map((row) => row.endedAt),
  };
}
