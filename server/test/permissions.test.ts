import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../app.ts";
import { pool } from "../config/db.ts";
import { resetDatabase } from "./db.ts";
import { createUser, loggedIn, publishedSet } from "./helpers.ts";

// Phase 7: who can use which route. Guests get a 401 (log in), logged-in
// users without the right role a 403 (no access).

type Method = "get" | "post" | "patch" | "delete";

function send(method: Method, url: string, cookie?: string) {
  const req = request(app)[method](url);
  return cookie ? req.set("Cookie", cookie) : req;
}

const SET = "/api/v1/subjects/javascript/sets/basics";

// The routes only students can use.
const STUDENT_ROUTES: [Method, string][] = [
  ["get", "/api/v1/me/dashboard"],
  ["get", `${SET}/test-sessions`],
  ["post", `${SET}/test-sessions`],
  ["get", `${SET}/test-sessions/1`],
  ["get", `${SET}/track-record`],
  ["post", `${SET}/study-sessions`],
];

// A sample of the admin routes, at least one per router.
const ADMIN_ROUTES: [Method, string][] = [
  ["get", "/api/v1/admin/dashboard"],
  ["get", "/api/v1/admin/subjects"],
  ["post", "/api/v1/admin/subjects"],
  ["get", "/api/v1/admin/subjects/javascript/sets"],
  ["delete", "/api/v1/admin/subjects/javascript"],
  ["get", "/api/v1/admin/subjects/javascript/sets/basics/cards"],
  ["get", "/api/v1/admin/users"],
  ["post", "/api/v1/admin/users"],
  ["patch", "/api/v1/admin/users/1/password"],
  ["delete", "/api/v1/admin/users/1"],
];

// The routes for any logged-in user's own account.
const ACCOUNT_ROUTES: [Method, string][] = [
  ["get", "/api/v1/me"],
  ["patch", "/api/v1/me"],
  ["delete", "/api/v1/me"],
  ["patch", "/api/v1/me/password"],
];

beforeEach(async () => {
  await resetDatabase();
  await publishedSet();
});

describe("guests", () => {
  it.each([...STUDENT_ROUTES, ...ADMIN_ROUTES, ...ACCOUNT_ROUTES])(
    "get a 401 from %s %s",
    async (method, url) => {
      const res = await send(method, url);
      expect(res.status).toBe(401);
    },
  );

  it("can read published content", async () => {
    expect((await send("get", "/api/v1/subjects")).status).toBe(200);
    expect((await send("get", SET)).status).toBe(200);
    expect((await send("get", `${SET}/cards`)).status).toBe(200);
  });
});

describe("students", () => {
  it.each(ADMIN_ROUTES)("get a 403 from %s %s", async (method, url) => {
    const { cookie } = await loggedIn("student");
    const res = await send(method, url, cookie);
    expect(res.status).toBe(403);
  });

  it("can use the student routes", async () => {
    const { cookie } = await loggedIn("student");
    expect((await send("get", "/api/v1/me/dashboard", cookie)).status).toBe(
      200,
    );
    expect((await send("get", `${SET}/test-sessions`, cookie)).status).toBe(
      200,
    );
    expect((await send("get", `${SET}/track-record`, cookie)).status).toBe(200);
  });
});

describe("admins", () => {
  it.each(STUDENT_ROUTES)("get a 403 from %s %s", async (method, url) => {
    const { cookie } = await loggedIn("admin");
    const res = await send(method, url, cookie);
    expect(res.status).toBe(403);
  });

  it("can use the admin routes", async () => {
    const { cookie } = await loggedIn("admin");
    for (const url of [
      "/api/v1/admin/dashboard",
      "/api/v1/admin/subjects",
      "/api/v1/admin/users",
    ]) {
      expect((await send("get", url, cookie)).status).toBe(200);
    }
  });

  it("lose access as soon as their role changes", async () => {
    // The role is read from the database on every request, not from the
    // cookie, so a cookie made while they were an admin stops working.
    const { id, cookie } = await loggedIn("admin");
    await pool.query("UPDATE users SET role = 'student' WHERE id = $1", [id]);

    const res = await send("get", "/api/v1/admin/dashboard", cookie);
    expect(res.status).toBe(403);
  });

  it("can create another admin", async () => {
    const { cookie } = await loggedIn("admin");
    const res = await send("post", "/api/v1/admin/users", cookie).send({
      email: "new.admin@example.com",
      password: "a-long-password",
    });

    expect(res.status).toBe(201);
    expect(res.body.data.data).toMatchObject({
      name: "new.admin",
      role: "admin",
    });
  });

  it("can change and delete students, but not other admins", async () => {
    const { cookie } = await loggedIn("admin");
    const student = await createUser({ role: "student" });
    const otherAdmin = await createUser({ role: "admin" });
    const users = "/api/v1/admin/users";

    const rename = (id: string) =>
      send("patch", `${users}/${id}`, cookie).send({ name: "Renamed" });
    const newPassword = (id: string) =>
      send("patch", `${users}/${id}/password`, cookie).send({
        password: "a-new-password",
      });
    const remove = (id: string) =>
      send("delete", `${users}/${id}`, cookie).send({
        password: "password123",
      });

    expect((await rename(otherAdmin.id)).status).toBe(404);
    expect((await newPassword(otherAdmin.id)).status).toBe(404);
    expect((await remove(otherAdmin.id)).status).toBe(404);
    const { rows } = await pool.query("SELECT name FROM users WHERE id = $1", [
      otherAdmin.id,
    ]);
    expect(rows).toEqual([{ name: "Admin" }]);

    // The other admin's password is unchanged too.
    const otherLogin = await request(app)
      .post("/api/v1/login")
      .send({ email: otherAdmin.email, password: "password123" });
    expect(otherLogin.status).toBe(200);

    expect((await rename(student.id)).status).toBe(200);
    expect((await remove(student.id)).status).toBe(204);
    const gone = await pool.query("SELECT id FROM users WHERE id = $1", [
      student.id,
    ]);
    expect(gone.rows).toHaveLength(0);
  });
});

describe("a student's tests", () => {
  it("can't be seen by another student", async () => {
    const { setId } = (
      await pool.query<{ setId: string }>(`SELECT id AS "setId" FROM sets`)
    ).rows[0];
    const ana = await loggedIn("student");
    const ben = await loggedIn("student");

    const { rows } = await pool.query<{ id: string }>(
      `INSERT INTO test_sessions
         (user_id, set_id, subject_name, set_name, timer_seconds, started_at, ended_at)
       VALUES ($1, $2, 'JavaScript', 'Basics', 30, now() - interval '5 minutes', now())
       RETURNING id`,
      [ana.id, setId],
    );
    const testId = rows[0].id;
    await pool.query(
      `INSERT INTO test_responses
         (test_session_id, question_number, card_id, question, answer, grade, clock_ms)
       SELECT $1, 1, id, question, answer, 4, 1000 FROM flashcards LIMIT 1`,
      [testId],
    );

    const anaSees = await send(
      "get",
      `${SET}/test-sessions/${testId}`,
      ana.cookie,
    );
    expect(anaSees.status).toBe(200);

    const benSees = await send(
      "get",
      `${SET}/test-sessions/${testId}`,
      ben.cookie,
    );
    expect(benSees.status).toBe(404);
    const benList = await send("get", `${SET}/test-sessions`, ben.cookie);
    expect(benList.body.data.data).toEqual([]);
  });
});
