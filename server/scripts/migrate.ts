import { readdir, readFile } from "node:fs/promises";
import { pool } from "../config/db.ts";

// Runs every migration that hasn't run on this database yet, in order.
// Run with `npm run migrate`.

const FOLDER = "migrations";

const client = await pool.connect();

try {
  // The list of migrations that have run.
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name   TEXT PRIMARY KEY,
      run_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);
  const { rows } = await client.query<{ name: string }>(
    "SELECT name FROM schema_migrations",
  );
  const done = new Set(rows.map((row) => row.name));

  // The numbers at the start of the names put them in order.
  const files = (await readdir(FOLDER))
    .filter((name) => name.endsWith(".sql"))
    .sort();
  const pending = files.filter((name) => !done.has(name));
  if (pending.length === 0) console.log("No new migrations.");

  for (const name of pending) {
    const sql = await readFile(`${FOLDER}/${name}`, "utf8");
    // A transaction: if any part fails, ROLLBACK undoes all of it, so a
    // migration never half runs.
    try {
      await client.query("BEGIN");
      await client.query(sql);
      await client.query("INSERT INTO schema_migrations (name) VALUES ($1)", [
        name,
      ]);
      await client.query("COMMIT");
      console.log(`Ran ${name}`);
    } catch (error) {
      await client.query("ROLLBACK");
      console.error(`${name} failed, so nothing in it was saved.`);
      throw error;
    }
  }
} finally {
  client.release();
  await pool.end();
}
