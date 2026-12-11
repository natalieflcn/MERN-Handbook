import { pool } from "../config/db.ts";

// Empties every table, so a test starts with no users or content. Call it
// in a beforeEach. RESTART IDENTITY starts the ids at 1 again; CASCADE
// empties tables that point at these ones too.
export async function resetDatabase() {
  const { rows } = await pool.query<{ tablename: string }>(
    `SELECT tablename FROM pg_tables
     WHERE schemaname = 'public' AND tablename <> 'schema_migrations'`,
  );
  if (rows.length === 0) return;
  const tables = rows.map((row) => `"${row.tablename}"`).join(", ");
  await pool.query(`TRUNCATE ${tables} RESTART IDENTITY CASCADE`);
}
