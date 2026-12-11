import { afterAll } from "vitest";
import { pool } from "../config/db.ts";
import { assertTestDatabase } from "./testDatabase.ts";

// Runs before each test file. Checked again here in case the config's
// DATABASE_URL was changed.
assertTestDatabase(process.env.DATABASE_URL);

// Each test file gets its own pool; close it so Vitest can exit.
afterAll(async () => {
  await pool.end();
});
