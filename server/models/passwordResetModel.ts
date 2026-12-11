import { pool } from "../config/db.ts";

// The queries about password reset links. `token` is always the hash.

// How long a reset link works.
export const MINUTES_VALID = 30;

// Deletes every link older than MINUTES_VALID, which can never be used.
// server.ts runs this every minute; the functions below run it too.
export async function deleteExpiredResets() {
  await pool.query("DELETE FROM password_resets WHERE expires_at <= now()");
}

// Replaces any older links, so only the newest one works.
export async function createPasswordReset(userId: string, token: string) {
  await deleteExpiredResets();
  await pool.query("DELETE FROM password_resets WHERE user_id = $1", [userId]);
  await pool.query(
    `INSERT INTO password_resets (reset_token, user_id, expires_at)
     VALUES ($1, $2, now() + make_interval(mins => $3))`,
    [token, userId, MINUTES_VALID],
  );
}

// Uses up a link and sets the new password (a hash). Returns false if the
// link is wrong, used or expired.
//
// WITH runs the DELETE first and calls the row it removed `used`. Being one
// query, the link can't be used up without the password changing.
export async function usePasswordReset(
  token: string,
  password: string,
): Promise<boolean> {
  const result = await pool.query(
    `WITH used AS (
       DELETE FROM password_resets
       WHERE reset_token = $1 AND expires_at > now()
       RETURNING user_id
     )
     UPDATE users
     SET password = $2, password_changed_at = now()
     FROM used
     WHERE users.id = used.user_id`,
    [token, password],
  );
  // A wrong or expired link: clear out expired links while here.
  if (result.rowCount !== 1) {
    await deleteExpiredResets();
    return false;
  }
  return true;
}
