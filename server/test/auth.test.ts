import { createHash } from "node:crypto";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../app.ts";
import { pool } from "../config/db.ts";
import { sendEmail } from "../utils/sendEmail.ts";
import { resetDatabase } from "./db.ts";
import { PASSWORD, cookieFor, createUser } from "./helpers.ts";

// Phase 7: signing up, logging in and out, /me, and changing or resetting a
// password.

// No email is sent: the tests read what would have been sent.
vi.mock("../utils/sendEmail.ts", () => ({
  sendEmail: vi.fn().mockResolvedValue(undefined),
}));
const sentEmails = vi.mocked(sendEmail);

beforeEach(async () => {
  await resetDatabase();
  sentEmails.mockClear();
});

// The login cookie a response set, ready to send back as a Cookie header.
function loginCookieFrom(res: request.Response) {
  const cookies = ([] as string[]).concat(res.headers["set-cookie"] ?? []);
  const cookie = cookies.find((c) => c.startsWith("login="));
  return cookie?.split(";")[0];
}

function getMe(cookie?: string) {
  const req = request(app).get("/api/v1/me");
  return cookie ? req.set("Cookie", cookie) : req;
}

function login(email: string, password: string) {
  return request(app).post("/api/v1/login").send({ email, password });
}

// ---- Signing up ----------------------------------------------------------

describe("POST /users (sign up)", () => {
  const newStudent = {
    name: "Ana",
    email: "ana@example.com",
    password: "a-long-password",
  };

  it("creates a student, logs them in and sends a welcome email", async () => {
    const res = await request(app).post("/api/v1/users").send(newStudent);

    expect(res.status).toBe(201);
    expect(res.body.data.data).toMatchObject({
      name: "Ana",
      email: "ana@example.com",
      role: "student",
    });
    expect(res.body.data.data).not.toHaveProperty("password");

    const setCookie = String(res.headers["set-cookie"]);
    expect(setCookie).toMatch(/HttpOnly/i);
    expect(setCookie).toMatch(/SameSite=Lax/i);
    const me = await getMe(loginCookieFrom(res));
    expect(me.status).toBe(200);
    expect(me.body.data.data.email).toBe("ana@example.com");

    expect(sentEmails).toHaveBeenCalledTimes(1);
    expect(sentEmails.mock.calls[0][0].to).toBe("ana@example.com");
  });

  it("can't create an admin, even when the request asks for one", async () => {
    const res = await request(app)
      .post("/api/v1/users")
      .send({ ...newStudent, role: "admin" });

    expect(res.status).toBe(201);
    expect(res.body.data.data.role).toBe("student");
  });

  it("refuses an email that's taken, in any case", async () => {
    await createUser({ email: "ana@example.com" });
    const res = await request(app)
      .post("/api/v1/users")
      .send({ ...newStudent, email: "ANA@example.com" });

    expect(res.status).toBe(409);
    expect(res.body.field).toBe("email");
    expect(loginCookieFrom(res)).toBeUndefined();
  });

  it("refuses a password under 8 characters", async () => {
    const res = await request(app)
      .post("/api/v1/users")
      .send({ ...newStudent, password: "short" });

    expect(res.status).toBe(400);
    expect(res.body.field).toBe("password");
    const { rows } = await pool.query("SELECT id FROM users");
    expect(rows).toHaveLength(0);
  });
});

// ---- Logging in and out --------------------------------------------------

describe("POST /login and /logout", () => {
  it("logs in with the right password, ignoring the email's case", async () => {
    await createUser({ email: "ana@example.com" });
    const res = await login("Ana@Example.com", PASSWORD);

    expect(res.status).toBe(200);
    expect(res.body.data.data.email).toBe("ana@example.com");
    expect(res.body.data.data).not.toHaveProperty("password");
    expect((await getMe(loginCookieFrom(res))).status).toBe(200);
  });

  it("gives the same answer for a wrong password and an unknown email", async () => {
    await createUser({ email: "ana@example.com" });
    const wrongPassword = await login("ana@example.com", "not-the-password");
    const unknownEmail = await login("nobody@example.com", PASSWORD);

    for (const res of [wrongPassword, unknownEmail]) {
      expect(res.status).toBe(401);
      expect(res.body.message).toBe("Incorrect email or password.");
      expect(loginCookieFrom(res)).toBeUndefined();
    }
  });

  it("logging out clears the cookie", async () => {
    const res = await request(app).post("/api/v1/logout");

    expect(res.status).toBe(204);
    const setCookie = String(res.headers["set-cookie"]);
    expect(setCookie).toMatch(/^login=;/);
    expect(setCookie).toMatch(/Expires=Thu, 01 Jan 1970/);
  });
});

// ---- Who the cookie belongs to -------------------------------------------

describe("GET /me", () => {
  it("is a 401 without a cookie", async () => {
    expect((await getMe()).status).toBe(401);
  });

  it("is a 401 with a cookie signed by anyone else", async () => {
    const { id } = await createUser();
    const real = cookieFor(id);
    // The same cookie with its signature (the part after the last dot)
    // changed, as if someone had edited the user id inside it.
    const forged = real.replace(/\.[^.]+$/, ".forgedsignature");

    expect((await getMe(forged)).status).toBe(401);
    expect((await getMe("login=not-a-jwt")).status).toBe(401);
  });

  it("is a 401 once the account is deleted", async () => {
    const { id } = await createUser();
    const cookie = cookieFor(id);
    await pool.query("DELETE FROM users WHERE id = $1", [id]);

    expect((await getMe(cookie)).status).toBe(401);
  });
});

// ---- Changing a password -------------------------------------------------

describe("PATCH /me/password", () => {
  function changePassword(cookie: string, currentPassword: string) {
    return request(app)
      .patch("/api/v1/me/password")
      .set("Cookie", cookie)
      .send({ currentPassword, newPassword: "a-new-password" });
  }

  it("needs the current password", async () => {
    const { id, email } = await createUser();
    const res = await changePassword(cookieFor(id), "wrong-password");

    // 400, not 401: the frontend would take a 401 to mean logged out.
    expect(res.status).toBe(400);
    expect(res.body.field).toBe("currentPassword");
    expect((await login(email, PASSWORD)).status).toBe(200);
  });

  it("logs out older cookies, and gives this one a new cookie", async () => {
    const { id, email } = await createUser();
    // Made a minute ago, like a login on another device.
    const otherDevice = cookieFor(id, 60);
    const res = await changePassword(cookieFor(id, 60), PASSWORD);

    expect(res.status).toBe(204);
    expect((await getMe(loginCookieFrom(res))).status).toBe(200);
    expect((await getMe(otherDevice)).status).toBe(401);
    expect((await login(email, PASSWORD)).status).toBe(401);
    expect((await login(email, "a-new-password")).status).toBe(200);
  });
});

// ---- Resetting a forgotten password --------------------------------------

describe("password reset", () => {
  function requestReset(email: string) {
    return request(app).post("/api/v1/password-reset").send({ email });
  }

  // The token in the link of the last email sent.
  function tokenFromLastEmail() {
    const email = sentEmails.mock.lastCall?.[0];
    return email?.text.match(/token=([a-f0-9]+)/)?.[1];
  }

  function resetWith(token: string, password = "a-new-password") {
    return request(app)
      .patch(`/api/v1/password-reset/${token}`)
      .send({ password });
  }

  it("answers the same whether or not the email has an account", async () => {
    await createUser({ email: "ana@example.com" });
    const known = await requestReset("ana@example.com");
    const unknown = await requestReset("nobody@example.com");

    expect(known.status).toBe(204);
    expect(unknown.status).toBe(204);
    // Only the real account got an email.
    expect(sentEmails).toHaveBeenCalledTimes(1);
    expect(sentEmails.mock.calls[0][0].to).toBe("ana@example.com");
  });

  it("the link sets a new password, logs out old cookies and works once", async () => {
    const { id, email } = await createUser({ email: "ana@example.com" });
    const oldCookie = cookieFor(id, 60);
    await requestReset(email);
    const token = tokenFromLastEmail()!;

    expect((await resetWith(token)).status).toBe(204);
    expect((await login(email, "a-new-password")).status).toBe(200);
    expect((await getMe(oldCookie)).status).toBe(401);

    const again = await resetWith(token, "another-password");
    expect(again.status).toBe(400);
    expect((await login(email, "another-password")).status).toBe(401);
  });

  it("only the newest link works", async () => {
    const { email } = await createUser({ email: "ana@example.com" });
    await requestReset(email);
    const first = tokenFromLastEmail()!;
    await requestReset(email);
    const second = tokenFromLastEmail()!;

    expect((await resetWith(first)).status).toBe(400);
    expect((await resetWith(second)).status).toBe(204);
  });

  it("an expired link doesn't work", async () => {
    const { email } = await createUser({ email: "ana@example.com" });
    await requestReset(email);
    const token = tokenFromLastEmail()!;
    await pool.query(
      "UPDATE password_resets SET expires_at = now() - interval '1 minute'",
    );

    expect((await resetWith(token)).status).toBe(400);
    expect((await login(email, PASSWORD)).status).toBe(200);
  });

  it("stores only a hash of the token", async () => {
    await createUser({ email: "ana@example.com" });
    await requestReset("ana@example.com");
    const token = tokenFromLastEmail()!;

    const { rows } = await pool.query(
      "SELECT reset_token FROM password_resets",
    );
    expect(rows).toHaveLength(1);
    // The SHA-256 of the token: a leaked database has no usable links.
    expect(rows[0].reset_token).toBe(
      createHash("sha256").update(token).digest("hex"),
    );
  });
});

// ---- Deleting your own account -------------------------------------------

describe("DELETE /me", () => {
  function deleteMe(cookie: string, password: string) {
    return request(app)
      .delete("/api/v1/me")
      .set("Cookie", cookie)
      .send({ password });
  }

  it("needs the password, and keeps the account if it's wrong", async () => {
    const { id } = await createUser();
    const cookie = cookieFor(id);
    const res = await deleteMe(cookie, "wrong-password");

    expect(res.status).toBe(400);
    expect(res.body.field).toBe("password");
    expect(res.headers["set-cookie"]).toBeUndefined();
    expect((await getMe(cookie)).status).toBe(200);
  });

  it("deletes the account and logs out", async () => {
    const { id, email } = await createUser();
    const cookie = cookieFor(id);
    const res = await deleteMe(cookie, PASSWORD);

    expect(res.status).toBe(204);
    expect(String(res.headers["set-cookie"])).toMatch(/^login=;/);
    expect((await getMe(cookie)).status).toBe(401);
    expect((await login(email, PASSWORD)).status).toBe(401);
  });
});
