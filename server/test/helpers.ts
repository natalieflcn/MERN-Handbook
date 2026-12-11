import jwt from "jsonwebtoken";
import { pool } from "../config/db.ts";
import { env } from "../config/env.ts";
import { LOGIN_COOKIE } from "../utils/loginCookie.ts";
import { hashPassword } from "../utils/password.ts";

// Helpers for API tests: accounts, login cookies and content, made straight
// in the database so each test only sends the requests it's about.

export const PASSWORD = "password123";

// Hashing is slow on purpose (bcrypt), so every account shares one hash.
let passwordHash: Promise<string> | undefined;

export async function createUser({
  role = "student",
  email = `${role}-${Math.random().toString(36).slice(2)}@example.com`,
  name = role === "admin" ? "Admin" : "Student",
}: { role?: "student" | "admin"; email?: string; name?: string } = {}) {
  passwordHash ??= hashPassword(PASSWORD);
  const { rows } = await pool.query<{ id: string }>(
    `INSERT INTO users (name, email, password, role, password_changed_at)
     VALUES ($1, $2, $3, $4, now() - interval '1 hour')
     RETURNING id`,
    [name, email, await passwordHash, role],
  );
  // An hour ago, so a cookie made now is newer than the password.
  return { id: rows[0].id, email };
}

// A login cookie for a user, as a Cookie header, without the login route.
// `madeSecondsAgo` makes an older cookie, like one from before a password
// change.
export function cookieFor(userId: string, madeSecondsAgo = 0) {
  const iat = Math.floor(Date.now() / 1000) - madeSecondsAgo;
  const token = jwt.sign({ userId, iat }, env.jwtSecret, { expiresIn: "7d" });
  return `${LOGIN_COOKIE}=${token}`;
}

// A user and their cookie, ready to send requests as them.
export async function loggedIn(role: "student" | "admin" = "student") {
  const user = await createUser({ role });
  return { ...user, cookie: cookieFor(user.id) };
}

// A published subject with one published set of `cards` cards.
export async function publishedSet(cards = 3) {
  const subject = await pool.query<{ id: string }>(
    `INSERT INTO subjects (name, slug, description, status)
     VALUES ('JavaScript', 'javascript', 'About it.', 'published')
     RETURNING id`,
  );
  const set = await pool.query<{ id: string }>(
    `INSERT INTO sets (subject_id, name, slug, description, status)
     VALUES ($1, 'Basics', 'basics', 'About it.', 'published')
     RETURNING id`,
    [subject.rows[0].id],
  );
  const setId = set.rows[0].id;
  for (let i = 1; i <= cards; i++) {
    await pool.query(
      "INSERT INTO flashcards (set_id, question, answer) VALUES ($1, $2, $3)",
      [setId, `Question ${i}?`, `Answer ${i}.`],
    );
  }
  return {
    subjectId: subject.rows[0].id,
    setId,
    url: "/api/v1/subjects/javascript/sets/basics",
  };
}
