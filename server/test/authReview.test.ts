import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../app.ts";
import { pool } from "../config/db.ts";
import { env } from "../config/env.ts";
import { sendEmail } from "../utils/sendEmail.ts";
import { hashPassword } from "../utils/password.ts";
import { resetDatabase } from "./db.ts";
import {
  PASSWORD,
  cookieFor,
  createUser,
  loggedIn,
  publishedSet,
} from "./helpers.ts";

// Phase 7, from the independent review: forged and expired cookies, hashes
// never leaking, an admin's changes to students, reset links per account,
// and ids that aren't numbers.

vi.mock("../utils/sendEmail.ts", () => ({
  sendEmail: vi.fn().mockResolvedValue(undefined),
}));
const sentEmails = vi.mocked(sendEmail);

beforeEach(async () => {
  await resetDatabase();
  sentEmails.mockClear();
});

const now = () => Math.floor(Date.now() / 1000);

function getMe(cookie: string) {
  return request(app).get("/api/v1/me").set("Cookie", cookie);
}

function login(email: string, password: string) {
  return request(app).post("/api/v1/login").send({ email, password });
}

// ---- Cookies that mustn't work --------------------------------------------

describe("login cookies", () => {
  it("an expired one is a 401", async () => {
    const { id } = await createUser();
    // Made 8 days ago, valid for 7.
    const token = jwt.sign(
      { userId: id, iat: now() - 8 * 86400 },
      env.jwtSecret,
      {
        expiresIn: "7d",
      },
    );
    expect((await getMe(`login=${token}`)).status).toBe(401);
  });

  it('an unsigned one (alg "none") is a 401', async () => {
    const { id } = await createUser();
    const part = (value: object) =>
      Buffer.from(JSON.stringify(value)).toString("base64url");
    const token = `${part({ alg: "none", typ: "JWT" })}.${part({ userId: id, iat: now() })}.`;
    expect((await getMe(`login=${token}`)).status).toBe(401);
  });

  it("one signed with another secret is a 401", async () => {
    const { id } = await createUser();
    const token = jwt.sign({ userId: id }, "not-the-secret");
    expect((await getMe(`login=${token}`)).status).toBe(401);
  });

  it("a real one for an account that never existed is a 401", async () => {
    expect((await getMe(cookieFor("999999"))).status).toBe(401);
  });

  it("a forged one makes a guest on guest routes, not an error", async () => {
    const { url } = await publishedSet();
    const forged = "login=not-a-jwt";
    const cards = await request(app).get(`${url}/cards`).set("Cookie", forged);
    expect(cards.status).toBe(200);
    // Guests get the first 3 cards.
    expect(cards.body.data.data).toHaveLength(3);
    expect((await getMe(forged)).status).toBe(401);
  });
});

// ---- Password hashes ------------------------------------------------------

describe("responses", () => {
  it("never contain a password hash", async () => {
    const admin = await loggedIn("admin");
    const student = await createUser({ email: "ana@example.com" });
    const signup = await request(app).post("/api/v1/users").send({
      name: "Ben",
      email: "ben@example.com",
      password: "a-long-password",
    });
    const asAdmin = (method: "get" | "post" | "patch", url: string) =>
      request(app)[method](url).set("Cookie", admin.cookie);

    const responses = [
      signup,
      await login("ana@example.com", PASSWORD),
      await getMe(cookieFor(student.id)),
      await request(app)
        .patch("/api/v1/me")
        .set("Cookie", cookieFor(student.id))
        .send({ name: "Ana" }),
      await asAdmin("get", "/api/v1/admin/users?role=student"),
      await asAdmin("get", "/api/v1/admin/users?role=admin"),
      await asAdmin("get", `/api/v1/admin/users/${student.id}`),
      await asAdmin("get", `/api/v1/admin/users/${admin.id}`),
      await asAdmin("post", "/api/v1/admin/users").send({
        email: "new.admin@example.com",
        password: "a-long-password",
      }),
      await asAdmin("patch", `/api/v1/admin/users/${student.id}`).send({
        name: "Ana B",
      }),
    ];

    for (const res of responses) {
      expect(res.status).toBeLessThan(300);
      const body = JSON.stringify(res.body);
      expect(body).not.toMatch(/\$2[aby]\$/); // a bcrypt hash
      expect(body).not.toMatch(/"password"/);
    }
  });
});

// ---- An admin changing a student -----------------------------------------

describe("an admin", () => {
  it("setting a student's password logs the student out", async () => {
    const admin = await loggedIn("admin");
    const student = await createUser({ email: "ana@example.com" });
    const studentCookie = cookieFor(student.id, 60);

    const res = await request(app)
      .patch(`/api/v1/admin/users/${student.id}/password`)
      .set("Cookie", admin.cookie)
      .send({ password: "a-new-password" });

    expect(res.status).toBe(204);
    expect((await getMe(studentCookie)).status).toBe(401);
    expect((await login("ana@example.com", PASSWORD)).status).toBe(401);
    expect((await login("ana@example.com", "a-new-password")).status).toBe(200);
  });

  it("deleting a student needs the admin's own password", async () => {
    const admin = await loggedIn("admin");
    const student = await createUser();
    // The admin gets a different password from the student's.
    await pool.query("UPDATE users SET password = $2 WHERE id = $1", [
      admin.id,
      await hashPassword("the-admins-password"),
    ]);
    const remove = (password: string) =>
      request(app)
        .delete(`/api/v1/admin/users/${student.id}`)
        .set("Cookie", admin.cookie)
        .send({ password });

    const withStudents = await remove(PASSWORD);
    expect(withStudents.status).toBe(400);
    expect(withStudents.body.field).toBe("password");
    const kept = await pool.query("SELECT id FROM users WHERE id = $1", [
      student.id,
    ]);
    expect(kept.rows).toHaveLength(1);

    expect((await remove("the-admins-password")).status).toBe(204);
  });
});

// ---- Changing your own email ----------------------------------------------

describe("PATCH /me", () => {
  it("refuses an email another account has, in any case", async () => {
    await createUser({ email: "ana@example.com" });
    const ben = await createUser({ email: "ben@example.com" });

    const res = await request(app)
      .patch("/api/v1/me")
      .set("Cookie", cookieFor(ben.id))
      .send({ email: "ANA@example.com" });

    expect(res.status).toBe(409);
    expect(res.body.field).toBe("email");
    const { rows } = await pool.query("SELECT email FROM users WHERE id = $1", [
      ben.id,
    ]);
    expect(rows).toEqual([{ email: "ben@example.com" }]);
  });
});

// ---- Reset links ----------------------------------------------------------

describe("reset links", () => {
  const requestReset = (email: string) =>
    request(app).post("/api/v1/password-reset").send({ email });
  const tokenFromLastEmail = () =>
    sentEmails.mock.lastCall?.[0].text.match(/token=([a-f0-9]+)/)?.[1];
  const resetWith = (token: string) =>
    request(app)
      .patch(`/api/v1/password-reset/${token}`)
      .send({ password: "a-new-password" });

  it("belong to one account each", async () => {
    await createUser({ email: "ana@example.com" });
    await createUser({ email: "ben@example.com" });
    await requestReset("ana@example.com");
    const anasToken = tokenFromLastEmail()!;
    // Ben's request doesn't cancel Ana's link.
    await requestReset("ben@example.com");

    expect((await resetWith(anasToken)).status).toBe(204);
    expect((await login("ana@example.com", "a-new-password")).status).toBe(200);
    expect((await login("ben@example.com", PASSWORD)).status).toBe(200);
  });

  it("a made-up token is a 400, not a crash", async () => {
    expect((await resetWith("abc")).status).toBe(400);
  });

  it("expired links are deleted", async () => {
    await createUser({ email: "ana@example.com" });
    await createUser({ email: "ben@example.com" });
    await requestReset("ana@example.com");
    await pool.query(
      "UPDATE password_resets SET expires_at = now() - interval '1 minute'",
    );

    // Someone else's request clears out Ana's expired link.
    await requestReset("ben@example.com");
    const afterRequest = await pool.query(
      "SELECT u.email FROM password_resets r JOIN users u ON u.id = r.user_id",
    );
    expect(afterRequest.rows).toEqual([{ email: "ben@example.com" }]);

    // So does trying a link that doesn't work.
    await pool.query(
      "UPDATE password_resets SET expires_at = now() - interval '1 minute'",
    );
    await resetWith("abc");
    const { rows } = await pool.query("SELECT 1 FROM password_resets");
    expect(rows).toHaveLength(0);
  });
});

// ---- Ids that aren't ids ---------------------------------------------------

describe("/admin/users/:userId", () => {
  it.each(["abc", "-1", "1.5", "99999999999999999999"])(
    "is a 404 for %s, never a 500",
    async (userId) => {
      const { cookie } = await loggedIn("admin");
      const base = `/api/v1/admin/users/${userId}`;
      const responses = [
        await request(app).get(base).set("Cookie", cookie),
        await request(app)
          .patch(base)
          .set("Cookie", cookie)
          .send({ name: "X" }),
        await request(app)
          .delete(base)
          .set("Cookie", cookie)
          .send({ password: PASSWORD }),
        await request(app)
          .patch(`${base}/password`)
          .set("Cookie", cookie)
          .send({ password: "a-new-password" }),
        await request(app).get(`${base}/test-sessions`).set("Cookie", cookie),
      ];
      for (const res of responses) expect(res.status).toBe(404);
    },
  );
});
