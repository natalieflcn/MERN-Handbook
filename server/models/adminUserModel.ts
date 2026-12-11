import { pool } from "../config/db.ts";
import type { User } from "./userModel.ts";

// The queries behind the admin Users pages. Changing an account is in
// userModel.

// ---- Lists ------------------------------------------------------------

export interface StudentRow extends User {
  // Null before their first test.
  averageScore: number | null;
}

export interface AdminRow extends User {
  subjectsCreated: number;
  setsCreated: number;
  cardsCreated: number;
}

const USER_COLUMNS = `
  users.id,
  users.name,
  users.email,
  users.role,
  users.created_at AS "joinedAt"
`;

// A student's average: their latest score on each set they've tested.
const SELECT_STUDENTS = `
  SELECT ${USER_COLUMNS},
         (SELECT ROUND(AVG(score))::int FROM latest_scores
          WHERE user_id = users.id) AS "averageScore"
  FROM users
  WHERE users.role = 'student'
`;

const SELECT_ADMINS = `
  SELECT ${USER_COLUMNS},
         (SELECT COUNT(*)::int FROM subjects
          WHERE created_by = users.id) AS "subjectsCreated",
         (SELECT COUNT(*)::int FROM sets
          WHERE created_by = users.id) AS "setsCreated",
         (SELECT COUNT(*)::int FROM flashcards
          WHERE created_by = users.id) AS "cardsCreated"
  FROM users
  WHERE users.role = 'admin'
`;

// As in subjectModel: user input only picks one of these. Ties go newest
// first. NULLS LAST keeps students with no tests at the end either way.
const ORDER_BY = {
  joined: {
    asc: `"joinedAt" ASC, users.id ASC`,
    desc: `"joinedAt" DESC, users.id DESC`,
  },
  name: {
    asc: `users.name COLLATE natural_sort ASC, "joinedAt" DESC`,
    desc: `users.name COLLATE natural_sort DESC, "joinedAt" DESC`,
  },
  score: {
    asc: `"averageScore" ASC NULLS LAST, "joinedAt" DESC`,
    desc: `"averageScore" DESC NULLS LAST, "joinedAt" DESC`,
  },
  cards: {
    asc: `"cardsCreated" ASC, "joinedAt" DESC`,
    desc: `"cardsCreated" DESC, "joinedAt" DESC`,
  },
};

const NAME_MATCHES = "strpos(lower(users.name), lower($1)) > 0";

interface ListOptions<Sort> {
  query: string;
  sort: Sort;
  direction: "asc" | "desc";
  limit: number;
  offset: number;
}

export type StudentSort = "joined" | "name" | "score";
export type AdminSort = "joined" | "name" | "cards";

// How many students or admins match a search.
export async function countUsers(
  role: User["role"],
  query: string,
): Promise<number> {
  const { rows } = await pool.query<{ count: number }>(
    `SELECT COUNT(*)::int AS count
     FROM users
     WHERE ${NAME_MATCHES} AND role = $2`,
    [query, role],
  );
  return rows[0].count;
}

export async function getStudents({
  query,
  sort,
  direction,
  limit,
  offset,
}: ListOptions<StudentSort>): Promise<StudentRow[]> {
  const { rows } = await pool.query<StudentRow>(
    `${SELECT_STUDENTS} AND ${NAME_MATCHES}
     ORDER BY ${ORDER_BY[sort][direction]}
     LIMIT $2 OFFSET $3`,
    [query, limit, offset],
  );
  return rows;
}

export async function getAdmins({
  query,
  sort,
  direction,
  limit,
  offset,
}: ListOptions<AdminSort>): Promise<AdminRow[]> {
  const { rows } = await pool.query<AdminRow>(
    `${SELECT_ADMINS} AND ${NAME_MATCHES}
     ORDER BY ${ORDER_BY[sort][direction]}
     LIMIT $2 OFFSET $3`,
    [query, limit, offset],
  );
  return rows;
}

// ---- One user ---------------------------------------------------------

export async function getStudent(id: string): Promise<StudentRow | undefined> {
  const { rows } = await pool.query<StudentRow>(
    `${SELECT_STUDENTS} AND users.id = $1`,
    [id],
  );
  return rows[0];
}

export async function getAdmin(id: string): Promise<AdminRow | undefined> {
  const { rows } = await pool.query<AdminRow>(
    `${SELECT_ADMINS} AND users.id = $1`,
    [id],
  );
  return rows[0];
}

// The numbers on a student's profile.
export async function getStudentStats(id: string) {
  const { rows } = await pool.query(
    `SELECT GREATEST(
              (SELECT MAX(ended_at) FROM test_sessions WHERE user_id = $1),
              (SELECT MAX(ended_at) FROM study_sessions WHERE user_id = $1)
            ) AS "lastActiveAt",
            (SELECT COUNT(*)::int FROM test_sessions
             WHERE user_id = $1) AS "testsTaken",
            (SELECT COALESCE(SUM(question_count), 0)::int FROM test_scores
             WHERE user_id = $1) AS "questionsAnswered",
            (SELECT COALESCE(SUM(mastered_count), 0)::int FROM latest_scores
             WHERE user_id = $1) AS "questionsMastered"`,
    [id],
  );
  return rows[0];
}

export async function countStudentTests(id: string): Promise<number> {
  const { rows } = await pool.query<{ count: number }>(
    "SELECT COUNT(*)::int AS count FROM test_sessions WHERE user_id = $1",
    [id],
  );
  return rows[0].count;
}

// One page of a student's tests on every set, newest first. COALESCE takes
// the first value that isn't NULL: the set's current name, or the one saved
// with the test if the set was deleted.
export async function getStudentTests(
  id: string,
  { limit, offset }: { limit: number; offset: number },
) {
  const { rows } = await pool.query(
    `SELECT test_scores.id,
            subjects.slug AS "subjectSlug",
            COALESCE(subjects.name, test_scores.subject_name) AS "subjectName",
            sets.slug AS "setSlug",
            COALESCE(sets.name, test_scores.set_name) AS "setName",
            test_scores.ended_at AS "endedAt",
            test_scores.question_count AS "questionCount",
            test_scores.score
     FROM test_scores
     LEFT JOIN sets ON sets.id = test_scores.set_id
     LEFT JOIN subjects ON subjects.id = sets.subject_id
     WHERE test_scores.user_id = $1
     ORDER BY test_scores.ended_at DESC, test_scores.id DESC
     LIMIT $2 OFFSET $3`,
    [id, limit, offset],
  );
  return rows;
}
