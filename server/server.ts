import { app } from "./app.ts";
import { pool } from "./config/db.ts";
import { env } from "./config/env.ts";
import { deleteExpiredResets } from "./models/passwordResetModel.ts";

// Starts the app and stops it cleanly. Run with `npm run dev`.

// Check the database first, so a problem shows up now and not on the first
// request.
try {
  await pool.query("SELECT 1");
  console.log("Database connected successfully!");
} catch (error) {
  console.error("Couldn't connect to the database. Is Postgres.app open?");
  throw error;
}

const server = app.listen(env.port, (error) => {
  // Such as the port already being in use.
  if (error) throw error;
  console.log(`Server running at http://localhost:${env.port}`);
});

// Deletes password reset links once their 30 minutes are up, checking
// every minute. unref() lets the server stop without waiting for it.
const cleanup = setInterval(() => {
  deleteExpiredResets().catch((error: unknown) => {
    console.error("Couldn't delete expired reset links:", error);
  });
}, 60 * 1000);
cleanup.unref();

// How long requests still running get to finish. Under 5 seconds, because
// `tsx watch` (npm run dev) force-kills the server after that.
const GRACE_MS = 3000;

let shuttingDown = false;

// Ctrl+C sends SIGINT; a hosting service sends SIGTERM. Stop taking new
// requests, let the current ones finish, then disconnect the database.
function shutDown(signal: NodeJS.Signals) {
  // A second Ctrl+C means "quit now".
  if (shuttingDown) {
    console.log("Quitting without waiting.");
    process.exit(1);
  }
  shuttingDown = true;
  clearInterval(cleanup);
  console.log(`${signal} received. Shutting down… (Ctrl+C again to quit now)`);

  // Without this, one request that never finishes keeps the server running.
  const timer = setTimeout(() => {
    console.log("Requests still running after 3 s; closing them.");
    server.closeAllConnections();
  }, GRACE_MS);

  // Runs once every connection has closed.
  server.close(async () => {
    clearTimeout(timer);
    try {
      await pool.end();
      console.log("Server stopped.");
      process.exit(0);
    } catch (error) {
      console.error("Couldn't disconnect the database:", error);
      process.exit(1);
    }
  });
}

process.on("SIGINT", shutDown);
process.on("SIGTERM", shutDown);
