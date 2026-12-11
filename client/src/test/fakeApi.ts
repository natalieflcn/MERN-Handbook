import { vi } from "vitest";
import type { Role, User } from "../features/auth/AuthContext";

// Stands in for the API, so tests run without a server. It replaces fetch
// and keeps its accounts in memory. It only knows the auth and account
// routes so far, and responds like the real ones (docs/devnotes/api-design.md).

interface Account extends User {
  password: string;
}

let accounts: Account[] = [];
let nextId = 1;
// Who the requests come from, like the login cookie.
let loggedIn: Account | undefined;

// Forgets every account. Call it before each test.
export function resetFakeApi() {
  accounts = [];
  nextId = 1;
  loggedIn = undefined;
}

// Adds an account, e.g. for a test to log in to, and returns its user.
export function addAccount(
  name: string,
  email: string,
  password: string,
  role: Role = "student",
): User {
  const account: Account = {
    id: String(nextId++),
    name: name.trim(),
    email: email.trim(),
    role,
    joinedAt: new Date(2026, 10, 2).getTime(),
    password,
  };
  accounts.push(account);
  return toUser(account);
}

// An account as it is now, to check what a page saved.
export function getAccount(email: string): Account | undefined {
  return accounts.find((a) => a.email.toLowerCase() === email.toLowerCase());
}

// Starts answering requests, from `user` (null: a guest).
export function startFakeApi(user: User | null) {
  loggedIn = accounts.find((a) => a.id === user?.id);

  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    const route = `${init.method} ${url.split("/api/v1")[1]}`;
    const body = JSON.parse((init.body as string | undefined) ?? "{}");
    const { status, data, ...error } = respond(route, body);

    if (status === 204) return new Response(null, { status });
    if (status >= 400)
      return Response.json({ status: "fail", ...error }, { status });
    return Response.json({ status: "success", data: { data } }, { status });
  });
}

// ---- Responses --------------------------------------------------------

interface Reply {
  status: number;
  data?: object;
  message?: string;
  field?: string;
}

const fail = (status: number, message: string, field?: string): Reply => ({
  status,
  message,
  field,
});

const success = (status: number, account: Account): Reply => ({
  status,
  data: {
    ...toUser(account),
    joinedAt: new Date(account.joinedAt).toISOString(),
  },
});

const EMAIL_TAKEN = fail(
  409,
  "An account with this email already exists.",
  "email",
);
const wrongPassword = (field: string) =>
  fail(400, "That password is incorrect.", field);

function respond(route: string, body: Record<string, string>): Reply {
  switch (route) {
    case "POST /login": {
      const account = getAccount(body.email);
      if (!account || account.password !== body.password) {
        return fail(401, "Incorrect email or password.");
      }
      loggedIn = account;
      return success(200, account);
    }
    case "POST /users":
      if (getAccount(body.email)) return EMAIL_TAKEN;
      addAccount(body.name, body.email, body.password);
      loggedIn = getAccount(body.email)!;
      return success(201, loggedIn);
    case "POST /logout":
      loggedIn = undefined;
      return { status: 204 };
    case "POST /password-reset":
      return { status: 204 };
    case "PATCH /password-reset/expired":
      return fail(
        400,
        "This reset link has expired. Request a new one to continue.",
      );
  }
  if (route.startsWith("PATCH /password-reset/")) return { status: 204 };

  // The rest need a login.
  if (!loggedIn) return fail(401, "Log in to continue.");

  switch (route) {
    case "GET /me":
      return success(200, loggedIn);
    case "PATCH /me": {
      const owner = getAccount(body.email);
      if (owner && owner !== loggedIn) return EMAIL_TAKEN;
      loggedIn.name = body.name.trim();
      loggedIn.email = body.email.trim();
      return success(200, loggedIn);
    }
    case "PATCH /me/password":
      if (loggedIn.password !== body.currentPassword) {
        return wrongPassword("currentPassword");
      }
      loggedIn.password = body.newPassword;
      return { status: 204 };
    case "DELETE /me":
      if (loggedIn.password !== body.password) return wrongPassword("password");
      accounts = accounts.filter((a) => a !== loggedIn);
      loggedIn = undefined;
      return { status: 204 };
    case "POST /admin/users":
      if (loggedIn.role !== "admin") {
        return fail(403, "You don't have access to this.");
      }
      if (getAccount(body.email)) return EMAIL_TAKEN;
      addAccount(body.email.split("@")[0], body.email, body.password, "admin");
      return success(201, getAccount(body.email)!);
  }
  return fail(404, `fakeApi doesn't handle ${route}.`);
}

// The account without its password.
function toUser({ id, name, email, role, joinedAt }: Account): User {
  return { id, name, email, role, joinedAt };
}
