import type { Role, User } from "./AuthContext";

// Mock auth API. Every function here stands in for a request to the
// backend (Phase 7) and is async for that reason, so the pages already
// handle waiting and failures. When the backend arrives, only this file
// changes.
//
// Accounts live in memory, so they last until the page reloads. Passwords
// are stored in plain text here only because nothing leaves the browser;
// the backend will hash them.

// Thrown for a request the server would refuse. `field` names the form
// field the message belongs to (e.g. "currentPassword"); without one, the
// message is about the whole form.
export class AuthError extends Error {
  field?: string;

  constructor(message: string, field?: string) {
    super(message);
    this.name = "AuthError";
    this.field = field;
  }
}

interface Account {
  user: User;
  password: string;
}

// Keyed by lowercased email, since emails are compared without case.
const accounts = new Map<string, Account>();
let nextId = 1;

// A short wait, so the "Saving…" states are visible in the browser. None
// in tests, which would otherwise spend their time waiting.
const DELAY_MS = import.meta.env.MODE === "test" ? 0 : 400;

function delay() {
  return new Promise((resolve) => setTimeout(resolve, DELAY_MS));
}

function normalize(email: string) {
  return email.trim().toLowerCase();
}

function createAccount(
  name: string,
  email: string,
  password: string,
  role: Role,
): User {
  const user: User = {
    id: `user-${nextId++}`,
    name: name.trim(),
    email: email.trim(),
    role,
    joinedAt: Date.now(),
  };
  accounts.set(normalize(email), { user, password });
  return user;
}

function accountById(userId: string): Account {
  for (const account of accounts.values()) {
    if (account.user.id === userId) return account;
  }
  throw new AuthError("Your account no longer exists. Log in again.");
}

function checkPassword(account: Account, password: string, field: string) {
  if (account.password !== password) {
    throw new AuthError("That password is incorrect.", field);
  }
}

// The part of an email before the @, used as a new admin's starting name.
function nameFromEmail(email: string) {
  return email.trim().split("@")[0];
}

// Logs in. A known email must use its password. An unknown email is a
// mock shortcut: it creates the account on the spot with the password
// given, as an admin if the email contains "admin", otherwise a student.
// The real login will only accept existing accounts.
export async function login(email: string, password: string): Promise<User> {
  await delay();
  const account = accounts.get(normalize(email));
  if (!account) {
    const role: Role = normalize(email).includes("admin") ? "admin" : "student";
    return createAccount(nameFromEmail(email), email, password, role);
  }
  if (account.password !== password) {
    throw new AuthError("Incorrect email or password.");
  }
  return account.user;
}

// Creates a student account and returns it, ready to log in.
export async function signup(
  name: string,
  email: string,
  password: string,
): Promise<User> {
  await delay();
  if (accounts.has(normalize(email))) {
    throw new AuthError("An account with this email already exists.", "email");
  }
  return createAccount(name, email, password, "student");
}

// Sends a reset link if the email has an account. Succeeds either way, so
// the page can't be used to find out which emails are registered.
export async function requestPasswordReset(email: string): Promise<void> {
  await delay();
  void email;
}

// Sets a new password using the token from a reset link. The mock accepts
// any token except "expired", which shows the failure case.
export async function resetPassword(
  token: string,
  password: string,
): Promise<void> {
  await delay();
  if (token === "expired") {
    throw new AuthError(
      "This reset link has expired. Request a new one to continue.",
    );
  }
  void password;
}

// Saves the name and email from the Profile section together. The email
// may stay the same; a new one must not belong to another account.
export async function updateProfile(
  userId: string,
  name: string,
  email: string,
): Promise<User> {
  await delay();
  const account = accountById(userId);

  const oldKey = normalize(account.user.email);
  const newKey = normalize(email);
  if (newKey !== oldKey && accounts.has(newKey)) {
    throw new AuthError("An account with this email already exists.", "email");
  }

  accounts.delete(oldKey);
  account.user = { ...account.user, name: name.trim(), email: email.trim() };
  accounts.set(newKey, account);
  return account.user;
}

export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  await delay();
  const account = accountById(userId);
  checkPassword(account, currentPassword, "currentPassword");
  account.password = newPassword;
}

export async function deleteAccount(
  userId: string,
  password: string,
): Promise<void> {
  await delay();
  const account = accountById(userId);
  checkPassword(account, password, "password");
  accounts.delete(normalize(account.user.email));
}

// Admins only: creates another admin account. The new admin logs in with
// this email and password and can change their name in Account Settings.
// (The backend must check that the caller is an admin.)
export async function createAdmin(
  email: string,
  password: string,
): Promise<User> {
  await delay();
  if (accounts.has(normalize(email))) {
    throw new AuthError("An account with this email already exists.", "email");
  }
  return createAccount(nameFromEmail(email), email, password, "admin");
}

// Tests only: forget every account, so each test starts empty.
export function resetMockAccounts() {
  accounts.clear();
  nextId = 1;
}
