import bcrypt from "bcrypt";
import { pool } from "../config/db.ts";
import { env } from "../config/env.ts";
import { SUBJECTS } from "../seeds/content.ts";

// Fills an empty database with two accounts and the starting content. Run
// with `npm run seed`, after `npm run migrate`.

// Anyone can read this password in the code, so it's for development only.
const PASSWORD = "password123";

if (env.isProduction) {
  throw new Error("Seeding creates accounts with a known password.");
}

const client = await pool.connect();

try {
  // One transaction: either everything is saved or nothing is.
  await client.query("BEGIN");

  const existing = await client.query(
    "SELECT id FROM users UNION ALL SELECT id FROM subjects LIMIT 1",
  );
  if (existing.rows.length > 0) {
    throw new Error("The database already has data, so nothing was added.");
  }

  // ---- Accounts ---------------------------------------------------------

  const hash = await bcrypt.hash(PASSWORD, 12);
  const insertUser = `
    INSERT INTO users (name, email, password, role)
    VALUES ($1, $2, $3, $4)
    RETURNING id
  `;
  const admin = await client.query<{ id: string }>(insertUser, [
    "Admin",
    "admin@example.com",
    hash,
    "admin",
  ]);
  await client.query(insertUser, [
    "Student",
    "student@example.com",
    hash,
    "student",
  ]);
  const adminId = admin.rows[0].id;

  // ---- Content (all published) ------------------------------------------

  // RETURNING gives back the new row's id, which the next level links to.
  for (const subject of SUBJECTS) {
    const { rows } = await client.query<{ id: string }>(
      `INSERT INTO subjects (name, slug, description, status, created_by)
       VALUES ($1, $2, $3, 'published', $4)
       RETURNING id`,
      [subject.name, subject.slug, subject.description, adminId],
    );
    const subjectId = rows[0].id;

    for (const set of subject.sets) {
      const { rows } = await client.query<{ id: string }>(
        `INSERT INTO sets
           (subject_id, name, slug, description, status, created_by)
         VALUES ($1, $2, $3, $4, 'published', $5)
         RETURNING id`,
        [subjectId, set.name, set.slug, set.description, adminId],
      );
      const setId = rows[0].id;

      // One at a time, because the ids set the order of the cards.
      for (const card of set.cards) {
        await client.query(
          `INSERT INTO flashcards (set_id, question, answer, created_by)
           VALUES ($1, $2, $3, $4)`,
          [setId, card.question, card.answer, adminId],
        );
      }
    }
  }

  await client.query("COMMIT");
  console.log("Added the accounts and content.");
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  client.release();
  await pool.end();
}
