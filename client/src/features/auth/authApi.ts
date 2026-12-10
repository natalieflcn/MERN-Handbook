import { createdBy, paginate } from "../content/contentApi";
import type { Page } from "../content/types";
import { findSubject } from "../study/data/mockStudyData";
import { testScore } from "../test/testSession";
import type { Role, User } from "./AuthContext";
import {
  generateActivity,
  getStudentStats,
  type StudentActivity,
  type StudentStats,
} from "./mockStudentActivity";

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

// A short wait on changes, so the "Saving…" states are visible in the
// browser. None in tests, which would otherwise spend their time waiting.
// Reads (the admin user lists) don't wait, like contentApi's: no page shows
// a loading state while it navigates, so a delay there only feels like a
// freeze (the admin dashboard fetches several pages of them).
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

// ---- Admin Users list -------------------------------------------------

// An account as the admin Users pages show it. Students carry their
// average score; admins, how much content they've written.
interface UserSummaryBase {
  id: string;
  name: string;
  email: string;
  joinedAt: number;
}

export interface StudentSummary extends UserSummaryBase {
  role: "student";
  // Mean of their latest score on each tested set, a whole percent; null
  // before their first test.
  averageScore: number | null;
}

export interface AdminSummary extends UserSummaryBase {
  role: "admin";
  // What they've added, counting anything deleted since.
  subjectsCreated: number;
  setsCreated: number;
  cardsCreated: number;
}

export type UserSummary = StudentSummary | AdminSummary;

// Made-up history for the seeded accounts (see mockStudentActivity.ts).
// Test history isn't stored per user yet, so other students have none
// until the backend keeps it. An admin's counts are their seeded starting
// numbers plus what they add in the browser (contentApi counts those).
const mockActivity = new Map<string, StudentActivity>();
const mockCreated = new Map<
  string,
  { subjects: number; sets: number; cards: number }
>();

const NO_ACTIVITY: StudentActivity = { tests: [], studySessions: [] };

function activityOf(userId: string): StudentActivity {
  return mockActivity.get(userId) ?? NO_ACTIVITY;
}

function summarize(user: User): UserSummary {
  const base = {
    id: user.id,
    name: user.name,
    email: user.email,
    joinedAt: user.joinedAt,
  };
  if (user.role === "student") {
    return {
      ...base,
      role: "student",
      averageScore: getStudentStats(activityOf(user.id)).average,
    };
  }
  const seeded = mockCreated.get(user.id);
  const added = createdBy(user.id);
  return {
    ...base,
    role: "admin",
    subjectsCreated: (seeded?.subjects ?? 0) + added.subjects,
    setsCreated: (seeded?.sets ?? 0) + added.sets,
    cardsCreated: (seeded?.cards ?? 0) + added.cards,
  };
}

export type SortDirection = "asc" | "desc";
export type StudentSort = "joined" | "name" | "score";
export type AdminSort = "joined" | "name" | "cards";

export interface UserListOptions<Sort> {
  // Matched anywhere in the name, ignoring case. Empty matches everyone.
  query: string;
  sort: Sort;
  direction: SortDirection;
  page: number;
}

// Compares two non-null values ascending.
function compare(a: string | number, b: string | number) {
  return typeof a === "string"
    ? a.localeCompare(b as string, "en", { sensitivity: "base" })
    : a - (b as number);
}

// The accounts with `role` whose name contains `query`, sorted by `key`.
// Missing values (a student with no tests) always come last, whichever
// way the list is sorted. Ties go newest first.
function listByRole<T extends UserSummary>(
  role: T["role"],
  query: string,
  key: (user: T) => string | number | null,
  direction: SortDirection,
): T[] {
  const needle = query.trim().toLowerCase();
  const sign = direction === "asc" ? 1 : -1;
  return [...accounts.values()]
    .map((account) => account.user)
    .filter(
      (user) => user.role === role && user.name.toLowerCase().includes(needle),
    )
    .map((user) => summarize(user) as T)
    .sort((a, b) => {
      const ka = key(a);
      const kb = key(b);
      if (ka !== kb) {
        if (ka === null) return 1;
        if (kb === null) return -1;
        const order = compare(ka, kb);
        if (order !== 0) return sign * order;
      }
      return b.joinedAt - a.joinedAt;
    });
}

// Admins only: GET /api/admin/students?query=&sort=&direction=&page=
export async function listStudents(
  options: UserListOptions<StudentSort>,
): Promise<Page<StudentSummary>> {
  const key = {
    joined: (s: StudentSummary) => s.joinedAt,
    name: (s: StudentSummary) => s.name,
    score: (s: StudentSummary) => s.averageScore,
  }[options.sort];
  return paginate(
    listByRole<StudentSummary>(
      "student",
      options.query,
      key,
      options.direction,
    ),
    options.page,
  );
}

// Admins only: GET /api/admin/admins?query=&sort=&direction=&page=
export async function listAdmins(
  options: UserListOptions<AdminSort>,
): Promise<Page<AdminSummary>> {
  const key = {
    joined: (a: AdminSummary) => a.joinedAt,
    name: (a: AdminSummary) => a.name,
    cards: (a: AdminSummary) => a.cardsCreated,
  }[options.sort];
  return paginate(
    listByRole<AdminSummary>("admin", options.query, key, options.direction),
    options.page,
  );
}

// Admins only: one account, student or admin, or null if there's none
// with this id.
export async function getUser(userId: string): Promise<UserSummary | null> {
  for (const account of accounts.values()) {
    if (account.user.id === userId) return summarize(account.user);
  }
  return null;
}

// ---- One student, for their profile ------------------------------------

// The student `userId`, or an error the profile page shows.
function studentAccount(userId: string): Account {
  for (const account of accounts.values()) {
    if (account.user.id === userId && account.user.role === "student") {
      return account;
    }
  }
  throw new AuthError("This student no longer exists.");
}

// Admins only: the profile's stat tiles.
export async function getStudentStatsFor(
  userId: string,
): Promise<StudentStats> {
  studentAccount(userId);
  return getStudentStats(activityOf(userId));
}

// One finished test in a student's history.
export interface StudentTest {
  id: string;
  subjectId: string;
  setId: string;
  // Looked up with the test, as the backend's join will.
  subjectName: string;
  setTitle: string;
  endedAt: number;
  // How many questions it had, and its score (testScore).
  questionCount: number;
  score: number;
}

// Admins only: GET /api/admin/students/:id/tests?page=. Newest first.
export async function listStudentTests(
  userId: string,
  page: number,
): Promise<Page<StudentTest>> {
  studentAccount(userId);
  const tests = activityOf(userId).tests.map((t) => {
    const subject = findSubject(t.subjectId);
    return {
      id: t.id,
      subjectId: t.subjectId,
      setId: t.setId,
      subjectName: subject?.name ?? "Unknown subject",
      setTitle:
        subject?.sets.find((s) => s.id === t.setId)?.title ?? "Unknown set",
      endedAt: t.endedAt,
      questionCount: t.responses.length,
      score: testScore(t.responses),
    };
  });
  return paginate(tests, page);
}

// Admins only: changes a student's name and email. The email must not
// belong to another account.
export async function updateStudent(
  userId: string,
  name: string,
  email: string,
): Promise<StudentSummary> {
  studentAccount(userId);
  const user = await updateProfile(userId, name, email);
  return summarize(user) as StudentSummary;
}

// Admins only: gives a student a new password, chosen by the admin. No
// current password is needed: the admin isn't the account's owner.
export async function setStudentPassword(
  userId: string,
  newPassword: string,
): Promise<void> {
  await delay();
  studentAccount(userId).password = newPassword;
}

// Admins only: emails the student a password reset link. Not used by the
// profile page, which sets the password directly instead (the user's
// choice); kept for a "send link" option later. The mock sends
// nothing; the real one goes through the same flow as Forgot Password.
export async function sendStudentPasswordReset(userId: string): Promise<void> {
  await delay();
  studentAccount(userId);
}

// Admins only: deletes a student account and its history, for good. The
// admin confirms with their own password.
export async function deleteStudent(
  adminId: string,
  adminPassword: string,
  userId: string,
): Promise<void> {
  await delay();
  checkPassword(accountById(adminId), adminPassword, "password");
  const account = studentAccount(userId);
  accounts.delete(normalize(account.user.email));
  mockActivity.delete(userId);
}

// ---- Seeded accounts --------------------------------------------------

const DAY_MS = 24 * 60 * 60 * 1000;

// [name, days since joining, rough average score (null: no tests),
// tests taken, study sessions, days since last active (null: never)].
// The activity matches the admin dashboard's made-up numbers.
const SEED_STUDENTS: [
  string,
  number,
  number | null,
  number,
  number,
  number | null,
][] = [
  ["Maya Chen", 2, null, 0, 3, 0],
  ["Jordan Patel", 4, 72, 6, 9, 0],
  ["Sam Okafor", 5, 88, 11, 14, 1],
  ["Priya Raman", 7, 54, 4, 2, 3],
  ["Lucas Moreau", 9, null, 0, 0, null],
  ["Aisha Bello", 12, 91, 19, 22, 0],
  ["Diego Alvarez", 14, 63, 7, 5, 6],
  ["Hana Suzuki", 17, 47, 3, 8, 2],
  ["Noah Fischer", 20, 79, 14, 10, 1],
  ["Zara Ahmed", 23, 100, 27, 31, 0],
  ["Ethan Brooks", 27, 58, 5, 1, 11],
  ["Leila Haddad", 31, null, 0, 6, 4],
  ["Owen Gallagher", 34, 84, 16, 12, 2],
  ["Mei Lin", 38, 69, 9, 18, 1],
  ["Tomás Silva", 41, 36, 2, 0, 19],
  ["Grace Kim", 45, 95, 24, 17, 0],
  ["Ravi Shankar", 50, 61, 8, 3, 8],
  ["Chloé Dubois", 54, 77, 12, 9, 5],
  ["Kwame Mensah", 59, 82, 21, 26, 1],
  ["Sofia Rossi", 63, null, 0, 1, 40],
  ["Ben Carter", 68, 49, 4, 2, 24],
  ["Yuki Tanaka", 72, 90, 30, 12, 3],
  ["Amara Nwosu", 77, 66, 10, 15, 6],
  ["Felix Wagner", 83, 74, 13, 4, 9],
  ["Isla Murray", 90, 58, 6, 7, 15],
];

// [name, days since joining, subjects, sets and cards created before the
// app loaded]
const SEED_ADMINS: [string, number, number, number, number][] = [
  ["Nina Ortiz", 120, 3, 9, 64],
  ["Marcus Reid", 110, 1, 5, 41],
  ["Elena Petrova", 95, 1, 4, 27],
  ["Kofi Asante", 60, 0, 2, 12],
  ["Ruth Abernathy", 30, 0, 1, 5],
  ["Daniel Park", 6, 0, 0, 0],
];

function seedAccount(name: string, daysAgo: number, role: Role): User {
  // "Tomás Silva" → tomas.silva@example.com: accents are stripped, since
  // many mail systems refuse them.
  const local = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/ /g, ".");
  const email = `${local}@example.com`;
  const user = createAccount(name, email, "password123", role);
  user.joinedAt = Date.now() - daysAgo * DAY_MS;
  return user;
}

// Fills in the seeded students and admins, so the Users lists aren't
// empty. Each can log in with their email (first.last@example.com) and
// "password123".
export function seedMockUsers() {
  const now = Date.now();
  SEED_STUDENTS.forEach(
    ([name, daysAgo, score, tests, studySessions, lastActive], i) => {
      const user = seedAccount(name, daysAgo, "student");
      mockActivity.set(
        user.id,
        generateActivity(
          user.id,
          {
            joinedDaysAgo: daysAgo,
            tests,
            studySessions,
            lastActiveDaysAgo: lastActive,
            targetScore: score,
          },
          i,
          now,
        ),
      );
    },
  );
  for (const [name, daysAgo, subjects, sets, cards] of SEED_ADMINS) {
    const user = seedAccount(name, daysAgo, "admin");
    mockCreated.set(user.id, { subjects, sets, cards });
  }
}

seedMockUsers();

// Tests only: forget every account, so each test starts empty. Call
// seedMockUsers() afterwards for the seeded accounts.
export function resetMockAccounts() {
  accounts.clear();
  mockActivity.clear();
  mockCreated.clear();
  nextId = 1;
}
