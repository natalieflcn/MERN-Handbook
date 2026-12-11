import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../app.ts";
import { pool } from "../config/db.ts";
import { resetDatabase } from "./db.ts";

// Checks the test setup itself: Supertest reaches the app, and the app
// reaches the empty, migrated test database.
describe("test setup", () => {
  beforeEach(resetDatabase);

  it("uses the test database", async () => {
    const { rows } = await pool.query("SELECT current_database() AS name");
    expect(rows[0].name).toBe("handbook_test");
  });

  it("answers requests through Supertest", async () => {
    const res = await request(app).get("/api/v1/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("success");
  });

  it("starts with an empty database", async () => {
    const res = await request(app).get("/api/v1/subjects");
    expect(res.status).toBe(200);
    expect(res.body.data.data).toEqual([]);
  });
});
