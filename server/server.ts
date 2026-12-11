import { app } from "./app.ts";
import { pool } from "./config/db.ts";
import { env } from "./config/env.ts";

// Starts the app and stops it cleanly. Run with `npm run dev`.

// Check the database first, so a problem shows up now and not on the first
// request.
try {
  await pool.query("SELECT 1");
  console.log("Database connected");
} catch (error) {
  console.error("Couldn't connect to the database. Is Postgres.app open?");
  throw error;
}

const server = app.listen(env.port, (error) => {
  // Such as the port already being in use.
  if (error) throw error;
  console.log(`Server running at http://localhost:${env.port}`);
});

// Ctrl+C sends SIGINT; a hosting service sends SIGTERM. Stop taking new
// requests, let the current ones finish, then disconnect the database.
function shutDown() {
  console.log("Shutting down…");
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}

process.on("SIGINT", shutDown);
process.on("SIGTERM", shutDown);
