import { pool } from "../config/db.ts";

// The queries about accounts. The password hash is only returned by
// getLogin and getPassword, so it can't end up in a response by accident.

export type Role = "student" | "admin";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  joinedAt: Date;
}

const COLUMNS = `id, name, email, role, created_at AS "joinedAt"`;

// ---- Reading ----------------------------------------------------------

export async function getUser(id: string): Promise<User | undefined> {
  const { rows } = await pool.query<User>(
    `SELECT ${COLUMNS} FROM users WHERE id = $1`,
    [id],
  );
  return rows[0];
}

// For logging in.
export async function getLogin(email: string) {
  const { rows } = await pool.query<{
    id: string;
    name: string;
    password: string;
  }>("SELECT id, name, password FROM users WHERE lower(email) = lower($1)", [
    email,
  ]);
  return rows[0];
}

// For confirming a logged-in user's password.
export async function getPassword(id: string): Promise<string | undefined> {
  const { rows } = await pool.query<{ password: string }>(
    "SELECT password FROM users WHERE id = $1",
    [id],
  );
  return rows[0]?.password;
}

// For checking a login cookie.
export async function getLoginStatus(id: string) {
  const { rows } = await pool.query<{ role: Role; passwordChangedAt: Date }>(
    `SELECT role, password_changed_at AS "passwordChangedAt"
     FROM users
     WHERE id = $1`,
    [id],
  );
  return rows[0];
}

// ---- Changing ---------------------------------------------------------

interface NewUser {
  name: string;
  email: string;
  password: string; // the hash
  role: Role;
}

export async function createUser({
  name,
  email,
  password,
  role,
}: NewUser): Promise<User> {
  const { rows } = await pool.query<User>(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING ${COLUMNS}`,
    [name, email, password, role],
  );
  return rows[0];
}

export async function updateUser(
  id: string,
  { name, email }: { name: string; email: string },
): Promise<User | undefined> {
  const { rows } = await pool.query<User>(
    `UPDATE users
     SET name = $2, email = $3
     WHERE id = $1
     RETURNING ${COLUMNS}`,
    [id, name, email],
  );
  return rows[0];
}

// `password` is the hash. The new date logs the user out everywhere (see
// getLoggedInUser in authController.ts).
export async function updatePassword(id: string, password: string) {
  await pool.query(
    `UPDATE users
     SET password = $2, password_changed_at = now()
     WHERE id = $1`,
    [id, password],
  );
}

// Their tests and study sessions go too (ON DELETE CASCADE).
export async function deleteUser(id: string) {
  await pool.query("DELETE FROM users WHERE id = $1", [id]);
}
