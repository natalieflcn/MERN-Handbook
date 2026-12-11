import { spawnSync } from "node:child_process";
import pg from "pg";
import {
  TEST_DATABASE_NAME,
  TEST_DATABASE_URL,
  assertTestDatabase,
} from "./testDatabase.ts";

// Runs once before all the test files: makes a brand-new test database and
// runs every migration on it, so each run starts from the current schema.
export default async function setup() {
  assertTestDatabase(TEST_DATABASE_URL);

  // CREATE DATABASE can't run inside the database it makes, so connect to
  // the `postgres` database that every Postgres server has.
  const admin = new pg.Client({
    connectionString: TEST_DATABASE_URL.replace(/\/[^/]+$/, "/postgres"),
  });
  await admin.connect();
  try {
    // FORCE closes connections left open by a test run that crashed.
    await admin.query(
      `DROP DATABASE IF EXISTS ${TEST_DATABASE_NAME} WITH (FORCE)`,
    );
    await admin.query(`CREATE DATABASE ${TEST_DATABASE_NAME}`);
  } finally {
    await admin.end();
  }

  // The same migration script as `npm run migrate`, pointed at the test
  // database. Variables set here win over the ones in .env.
  const result = spawnSync("node_modules/.bin/tsx", ["scripts/migrate.ts"], {
    env: {
      ...process.env,
      NODE_ENV: "test",
      DATABASE_URL: TEST_DATABASE_URL,
      JWT_SECRET: "test-secret",
    },
    encoding: "utf8",
  });
  if (result.status !== 0) {
    throw new Error(`Migrations failed:\n${result.stderr || result.stdout}`);
  }
}
