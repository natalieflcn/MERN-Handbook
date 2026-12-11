import { Pool } from "pg";
import { env } from "./env.ts";

// The connection to PostgreSQL. A pool keeps several connections open and
// lends one to each query, which is faster than connecting every time.
//
// Always pass values separately, never inside the SQL text, so that user
// input can't be run as SQL:
//
//   pool.query("SELECT id, name FROM subjects WHERE slug = $1", [slug]);
export const pool = new Pool({
  connectionString: env.databaseUrl,
  connectionTimeoutMillis: 5000, // give up instead of waiting forever
});

// An unused connection dropped, perhaps because Postgres restarted. The pool
// replaces it, but without this listener the error would crash the server.
pool.on("error", (error) => {
  console.error("Lost a database connection:", error.message);
});
