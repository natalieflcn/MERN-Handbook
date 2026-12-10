import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as api from "./authApi";
import { AuthError } from "./authApi";
import type {
  AdminSort,
  AdminSummary,
  StudentSort,
  StudentSummary,
} from "./authApi";
import * as contentApi from "../content/contentApi";
import { MAX_CARDS_PER_SET } from "../content/types";

beforeEach(() => {
  api.resetMockAccounts();
});

// Resolves to the AuthError a call rejects with, so tests can check its
// message and field.
async function errorFrom(promise: Promise<unknown>): Promise<AuthError> {
  try {
    await promise;
  } catch (err) {
    if (err instanceof AuthError) return err;
    throw err;
  }
  throw new Error("Expected the call to fail.");
}

describe("login", () => {
  it("creates an unknown email's account as a student, then requires its password", async () => {
    const user = await api.login("ada@example.com", "first-pass");
    expect(user).toMatchObject({
      name: "ada",
      email: "ada@example.com",
      role: "student",
    });

    expect(await api.login("ADA@example.com ", "first-pass")).toEqual(user);
    const err = await errorFrom(api.login("ada@example.com", "wrong-pass"));
    expect(err.message).toBe("Incorrect email or password.");
    expect(err.field).toBeUndefined();
  });

  it("makes an email containing admin an admin", async () => {
    expect((await api.login("admin@example.com", "x")).role).toBe("admin");
  });
});

describe("signup", () => {
  it("creates a student and refuses the same email twice, in any case", async () => {
    const user = await api.signup(
      " Ada Lovelace ",
      "ada@example.com",
      "pass1234",
    );
    expect(user).toMatchObject({ name: "Ada Lovelace", role: "student" });

    const err = await errorFrom(
      api.signup("Ada", "Ada@Example.com", "pass1234"),
    );
    expect(err.field).toBe("email");
  });

  it("can't be used to make an admin", async () => {
    expect((await api.signup("A", "admin@example.com", "pass1234")).role).toBe(
      "student",
    );
  });
});

describe("account changes", () => {
  it("saves a trimmed name and email together, keeping everything else", async () => {
    const user = await api.signup("Ada", "ada@example.com", "pass1234");
    expect(
      await api.updateProfile(user.id, "  Ada L.  ", "  new@example.com "),
    ).toEqual({ ...user, name: "Ada L.", email: "new@example.com" });
  });

  it("logs in with the new email afterwards and frees the old one", async () => {
    const user = await api.signup("Ada", "ada@example.com", "pass1234");
    await api.updateProfile(user.id, "Ada", "new@example.com");

    const relogged = await api.login("new@example.com", "pass1234");
    expect(relogged).toMatchObject({
      id: user.id,
      name: "Ada",
      email: "new@example.com",
    });
    // The old email is free again, so logging in with it makes a new account.
    expect((await api.login("ada@example.com", "other")).id).not.toBe(user.id);
  });

  it("allows keeping the same email, in any case, while changing the name", async () => {
    const user = await api.signup("Ada", "ada@example.com", "pass1234");
    expect(
      await api.updateProfile(user.id, "Ada L.", "ada@example.com"),
    ).toMatchObject({
      name: "Ada L.",
      email: "ada@example.com",
    });
    expect(
      (await api.updateProfile(user.id, "Ada L.", "ADA@Example.com")).id,
    ).toBe(user.id);
    expect((await api.login("ada@example.com", "pass1234")).id).toBe(user.id);
  });

  it("refuses an email that belongs to another account, on the email field", async () => {
    const user = await api.signup("Ada", "ada@example.com", "pass1234");
    await api.signup("Bob", "bob@example.com", "pass1234");

    const taken = await errorFrom(
      api.updateProfile(user.id, "Ada L.", " Bob@Example.com "),
    );
    expect(taken.message).toBe("An account with this email already exists.");
    expect(taken.field).toBe("email");

    // Nothing was saved, and Bob's account is untouched.
    expect(await api.login("ada@example.com", "pass1234")).toMatchObject({
      id: user.id,
      name: "Ada",
    });
    expect((await api.login("bob@example.com", "pass1234")).name).toBe("Bob");
  });

  it("keeps the account's password after the email changes", async () => {
    const user = await api.signup("Ada", "ada@example.com", "pass1234");
    await api.updateProfile(user.id, "Ada", "new@example.com");
    const err = await errorFrom(api.login("new@example.com", "wrong"));
    expect(err.message).toBe("Incorrect email or password.");
  });

  it("refuses an unknown user", async () => {
    const gone = await errorFrom(
      api.updateProfile("user-404", "Ada", "ada@example.com"),
    );
    expect(gone.message).toMatch(/no longer exists/);
  });

  it("changes the password only with the current one", async () => {
    const user = await api.signup("Ada", "ada@example.com", "pass1234");
    const err = await errorFrom(
      api.changePassword(user.id, "nope", "newpass12"),
    );
    expect(err.field).toBe("currentPassword");

    await api.changePassword(user.id, "pass1234", "newpass12");
    await errorFrom(api.login("ada@example.com", "pass1234"));
    expect((await api.login("ada@example.com", "newpass12")).id).toBe(user.id);
  });

  it("deletes the account only with its password", async () => {
    const user = await api.signup("Ada", "ada@example.com", "pass1234");
    const err = await errorFrom(api.deleteAccount(user.id, "nope"));
    expect(err.field).toBe("password");

    await api.deleteAccount(user.id, "pass1234");
    const gone = await errorFrom(
      api.updateProfile(user.id, "Ada", "ada@example.com"),
    );
    expect(gone.message).toMatch(/no longer exists/);
  });
});

describe("createAdmin", () => {
  it("creates an admin who can then log in, named from the email", async () => {
    const admin = await api.createAdmin("grace@example.com", "pass1234");
    expect(admin).toMatchObject({ name: "grace", role: "admin" });
    expect((await api.login("grace@example.com", "pass1234")).role).toBe(
      "admin",
    );

    const err = await errorFrom(
      api.createAdmin("grace@example.com", "pass1234"),
    );
    expect(err.field).toBe("email");
  });
});

// ---- Admin Users list -------------------------------------------------

const DAY_MS = 24 * 60 * 60 * 1000;
const NOW = new Date(2026, 11, 9, 12).getTime();

// Seeds the mock students and admins with the clock at NOW, so their join
// dates are fixed. Only Date is faked; the API's short delay still runs.
function seedAtNow() {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
  api.seedMockUsers();
}

// Options with the defaults (everyone, newest joined, page 1) filled in.
function studentOptions(
  options: Partial<api.UserListOptions<StudentSort>> = {},
): api.UserListOptions<StudentSort> {
  return { query: "", sort: "joined", direction: "desc", page: 1, ...options };
}
function adminOptions(
  options: Partial<api.UserListOptions<AdminSort>> = {},
): api.UserListOptions<AdminSort> {
  return { query: "", sort: "joined", direction: "desc", page: 1, ...options };
}

// Every student the options match, across all pages.
async function allStudents(
  options: Partial<api.UserListOptions<StudentSort>> = {},
): Promise<StudentSummary[]> {
  const first = await api.listStudents(studentOptions(options));
  const all = [...first.items];
  for (let page = 2; page <= first.pageCount; page++) {
    all.push(
      ...(await api.listStudents(studentOptions({ ...options, page }))).items,
    );
  }
  return all;
}

async function allAdmins(
  options: Partial<api.UserListOptions<AdminSort>> = {},
): Promise<AdminSummary[]> {
  const first = await api.listAdmins(adminOptions(options));
  const all = [...first.items];
  for (let page = 2; page <= first.pageCount; page++) {
    all.push(
      ...(await api.listAdmins(adminOptions({ ...options, page }))).items,
    );
  }
  return all;
}

const studentNames = async (
  options: Partial<api.UserListOptions<StudentSort>> = {},
) => (await allStudents(options)).map((s) => s.name);
const adminNames = async (
  options: Partial<api.UserListOptions<AdminSort>> = {},
) => (await allAdmins(options)).map((a) => a.name);

async function studentNamed(name: string) {
  const found = (await allStudents({ query: name })).find(
    (s) => s.name === name,
  );
  if (!found) throw new Error(`No student named ${name}.`);
  return found;
}
async function adminNamed(name: string) {
  const found = (await allAdmins({ query: name })).find((a) => a.name === name);
  if (!found) throw new Error(`No admin named ${name}.`);
  return found;
}

// The 25 seeded students, newest joined first.
const NEWEST_STUDENTS = [
  "Maya Chen",
  "Jordan Patel",
  "Sam Okafor",
  "Priya Raman",
  "Lucas Moreau",
  "Aisha Bello",
  "Diego Alvarez",
  "Hana Suzuki",
  "Noah Fischer",
  "Zara Ahmed",
  "Ethan Brooks",
  "Leila Haddad",
  "Owen Gallagher",
  "Mei Lin",
  "Tomás Silva",
  "Grace Kim",
  "Ravi Shankar",
  "Chloé Dubois",
  "Kwame Mensah",
  "Sofia Rossi",
  "Ben Carter",
  "Yuki Tanaka",
  "Amara Nwosu",
  "Felix Wagner",
  "Isla Murray",
];

// The 6 seeded admins, newest joined first.
const NEWEST_ADMINS = [
  "Daniel Park",
  "Ruth Abernathy",
  "Kofi Asante",
  "Elena Petrova",
  "Marcus Reid",
  "Nina Ortiz",
];

// The four seeded students with no tests, newest first.
const UNTESTED = ["Maya Chen", "Lucas Moreau", "Leila Haddad", "Sofia Rossi"];

describe("seedMockUsers", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("leaves both lists empty after a reset, on page 1 of 1, until they're seeded", async () => {
    const empty = { items: [], total: 0, page: 1, pageCount: 1, pageSize: 10 };
    expect(await api.listStudents(studentOptions())).toEqual(empty);
    expect(await api.listAdmins(adminOptions())).toEqual(empty);
    expect(await api.listStudents(studentOptions({ page: 3 }))).toMatchObject({
      page: 1,
      items: [],
    });
  });

  it("seeds 25 students and 6 admins", async () => {
    seedAtNow();
    expect((await api.listStudents(studentOptions())).total).toBe(25);
    expect((await api.listAdmins(adminOptions())).total).toBe(6);
    expect(await studentNames()).toEqual(NEWEST_STUDENTS);
    expect(await adminNames()).toEqual(NEWEST_ADMINS);
  });

  it("gives each seeded student a lowercased first.last email, their join date and their score", async () => {
    seedAtNow();
    const [maya, jordan] = (await api.listStudents(studentOptions())).items;
    expect(maya).toEqual({
      id: maya.id,
      name: "Maya Chen",
      email: "maya.chen@example.com",
      joinedAt: NOW - 2 * DAY_MS,
      role: "student",
      averageScore: null,
    });
    expect(jordan).toMatchObject({
      email: "jordan.patel@example.com",
      joinedAt: NOW - 4 * DAY_MS,
      averageScore: 72,
    });
    // Worked out from each student's generated history, so it lands near,
    // not exactly on, the seeded target (Isla's is 58).
    expect(await studentNamed("Isla Murray")).toMatchObject({
      joinedAt: NOW - 90 * DAY_MS,
      averageScore: 59,
    });
    expect(await studentNamed("Hana Suzuki")).toMatchObject({
      averageScore: 49,
    });
    expect(await studentNamed("Tomás Silva")).toMatchObject({
      averageScore: 40,
    });

    const students = await allStudents();
    expect(
      students.filter((s) => s.averageScore === null).map((s) => s.name),
    ).toEqual(UNTESTED);
    expect(students.every((s) => s.role === "student")).toBe(true);
  });

  it("gives each seeded admin a first.last email, their join date and their seeded subject, set and card counts", async () => {
    seedAtNow();
    const admins = await allAdmins();
    expect(
      admins.map((a) => [
        a.name,
        a.email,
        (NOW - a.joinedAt) / DAY_MS,
        a.subjectsCreated,
        a.setsCreated,
        a.cardsCreated,
      ]),
    ).toEqual([
      ["Daniel Park", "daniel.park@example.com", 6, 0, 0, 0],
      ["Ruth Abernathy", "ruth.abernathy@example.com", 30, 0, 1, 5],
      ["Kofi Asante", "kofi.asante@example.com", 60, 0, 2, 12],
      ["Elena Petrova", "elena.petrova@example.com", 95, 1, 4, 27],
      ["Marcus Reid", "marcus.reid@example.com", 110, 1, 5, 41],
      ["Nina Ortiz", "nina.ortiz@example.com", 120, 3, 9, 64],
    ]);
    expect(admins[0]).toEqual({
      id: admins[0].id,
      name: "Daniel Park",
      email: "daniel.park@example.com",
      joinedAt: NOW - 6 * DAY_MS,
      role: "admin",
      subjectsCreated: 0,
      setsCreated: 0,
      cardsCreated: 0,
    });
  });

  it("strips accents from seeded emails but keeps them in names", async () => {
    seedAtNow();
    expect(await studentNamed("Tomás Silva")).toMatchObject({
      email: "tomas.silva@example.com",
    });
    expect(await studentNamed("Chloé Dubois")).toMatchObject({
      email: "chloe.dubois@example.com",
    });
    expect(
      (await allStudents()).every((s) =>
        /^[a-z.]+@example\.com$/.test(s.email),
      ),
    ).toBe(true);
    expect(
      await api.login("chloe.dubois@example.com", "password123"),
    ).toMatchObject({ name: "Chloé Dubois", role: "student" });
  });

  it("gives all 31 seeded accounts different ids", async () => {
    seedAtNow();
    const ids = [...(await allStudents()), ...(await allAdmins())].map(
      (u) => u.id,
    );
    expect(new Set(ids).size).toBe(31);
  });

  it("lets a seeded student or admin log in with their email and password123", async () => {
    seedAtNow();
    expect(
      await api.login("Zara.Ahmed@example.com", "password123"),
    ).toMatchObject({ name: "Zara Ahmed", role: "student" });
    expect(
      await api.login("nina.ortiz@example.com", "password123"),
    ).toMatchObject({ name: "Nina Ortiz", role: "admin" });
    const err = await errorFrom(api.login("zara.ahmed@example.com", "nope"));
    expect(err.message).toBe("Incorrect email or password.");
  });

  it("doesn't reseed on reset, and forgets scores and card counts", async () => {
    seedAtNow();
    api.resetMockAccounts();
    expect((await api.listStudents(studentOptions())).total).toBe(0);
    expect((await api.listAdmins(adminOptions())).total).toBe(0);

    // Ids restart at user-1, so new accounts reuse ids that had a score or
    // a card count before; none of it carries over.
    for (let i = 0; i < 31; i++) {
      await api.signup(`S ${i}`, `s${i}@example.com`, "pass1234");
    }
    for (let i = 0; i < 31; i++) {
      await api.createAdmin(`a${i}@example.com`, "pass1234");
    }
    expect((await allStudents()).every((s) => s.averageScore === null)).toBe(
      true,
    );
    expect(
      (await allAdmins()).every(
        (a) =>
          a.subjectsCreated === 0 &&
          a.setsCreated === 0 &&
          a.cardsCreated === 0,
      ),
    ).toBe(true);
    // Nor does a reused id inherit a seeded student's history.
    const [first] = await allStudents();
    expect(await api.getStudentStatsFor(first.id)).toMatchObject({
      testsTaken: 0,
      lastActiveAt: null,
    });
  });
});

describe("listStudents", () => {
  beforeEach(() => {
    seedAtNow();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("pages 10 at a time, newest joined first", async () => {
    const page1 = await api.listStudents(studentOptions());
    expect(page1).toMatchObject({
      total: 25,
      page: 1,
      pageCount: 3,
      pageSize: 10,
    });
    expect(page1.items.map((s) => s.name)).toEqual(
      NEWEST_STUDENTS.slice(0, 10),
    );
    expect(
      (await api.listStudents(studentOptions({ page: 2 }))).items.map(
        (s) => s.name,
      ),
    ).toEqual(NEWEST_STUDENTS.slice(10, 20));
    const page3 = await api.listStudents(studentOptions({ page: 3 }));
    expect(page3.page).toBe(3);
    expect(page3.items.map((s) => s.name)).toEqual(NEWEST_STUDENTS.slice(20));
  });

  it("clamps the page to a real one", async () => {
    const first = await api.listStudents(studentOptions());
    const last = await api.listStudents(studentOptions({ page: 3 }));
    for (const page of [0, -2, Number.NaN]) {
      expect(await api.listStudents(studentOptions({ page }))).toEqual(first);
    }
    expect(await api.listStudents(studentOptions({ page: 99 }))).toEqual(last);
    expect((await api.listStudents(studentOptions({ page: 2.7 }))).page).toBe(
      2,
    );
  });

  it("sorts oldest joined first", async () => {
    expect(await studentNames({ direction: "asc" })).toEqual(
      [...NEWEST_STUDENTS].reverse(),
    );
  });

  it("sorts by name A–Z and Z–A", async () => {
    const az = [
      "Aisha Bello",
      "Amara Nwosu",
      "Ben Carter",
      "Chloé Dubois",
      "Diego Alvarez",
      "Ethan Brooks",
      "Felix Wagner",
      "Grace Kim",
      "Hana Suzuki",
      "Isla Murray",
      "Jordan Patel",
      "Kwame Mensah",
      "Leila Haddad",
      "Lucas Moreau",
      "Maya Chen",
      "Mei Lin",
      "Noah Fischer",
      "Owen Gallagher",
      "Priya Raman",
      "Ravi Shankar",
      "Sam Okafor",
      "Sofia Rossi",
      "Tomás Silva",
      "Yuki Tanaka",
      "Zara Ahmed",
    ];
    expect(await studentNames({ sort: "name", direction: "asc" })).toEqual(az);
    expect(await studentNames({ sort: "name", direction: "desc" })).toEqual(
      [...az].reverse(),
    );
  });

  it("sorts by score highest first, ties newest first, with no-score students last", async () => {
    expect(await studentNames({ sort: "score", direction: "desc" })).toEqual([
      "Zara Ahmed",
      "Grace Kim",
      // Both 91: Aisha joined 12 days ago, Yuki 72.
      "Aisha Bello",
      "Yuki Tanaka",
      "Sam Okafor",
      "Owen Gallagher",
      "Kwame Mensah",
      "Noah Fischer",
      "Chloé Dubois",
      "Felix Wagner",
      "Jordan Patel",
      "Mei Lin",
      "Amara Nwosu",
      "Diego Alvarez",
      "Ravi Shankar",
      "Ethan Brooks",
      "Isla Murray",
      "Priya Raman",
      "Hana Suzuki",
      "Ben Carter",
      "Tomás Silva",
      ...UNTESTED,
    ]);
    expect(
      (await allStudents({ sort: "score", direction: "desc" }))
        .slice(0, 5)
        .map((s) => s.averageScore),
    ).toEqual([100, 96, 91, 91, 88]);
  });

  it("sorts by score lowest first, still with ties newest first and no-score students last", async () => {
    expect(await studentNames({ sort: "score", direction: "asc" })).toEqual([
      "Tomás Silva",
      "Ben Carter",
      "Hana Suzuki",
      "Priya Raman",
      "Isla Murray",
      "Ethan Brooks",
      "Ravi Shankar",
      "Diego Alvarez",
      "Amara Nwosu",
      "Mei Lin",
      "Jordan Patel",
      "Felix Wagner",
      "Chloé Dubois",
      "Noah Fischer",
      "Kwame Mensah",
      "Owen Gallagher",
      "Sam Okafor",
      // Both 91: still newest joined first, even ascending.
      "Aisha Bello",
      "Yuki Tanaka",
      "Grace Kim",
      "Zara Ahmed",
      ...UNTESTED,
    ]);
  });

  it("keeps no-score students last on the last page, where they spill over", async () => {
    const page3 = await api.listStudents(
      studentOptions({ sort: "score", direction: "asc", page: 3 }),
    );
    expect(page3.items.map((s) => s.averageScore)).toEqual([
      100,
      null,
      null,
      null,
      null,
    ]);
  });

  it("searches anywhere in the name, ignoring case, keeping the sort", async () => {
    // "ch" is in Chen, Fischer and Chloé.
    expect(await studentNames({ query: "ch" })).toEqual([
      "Maya Chen",
      "Noah Fischer",
      "Chloé Dubois",
    ]);
    expect(await studentNames({ query: "CH" })).toEqual(
      await studentNames({ query: "ch" }),
    );
    expect(
      await studentNames({ query: "ch", sort: "name", direction: "asc" }),
    ).toEqual(["Chloé Dubois", "Maya Chen", "Noah Fischer"]);
    expect(await studentNames({ query: "Maya Chen" })).toEqual(["Maya Chen"]);
  });

  it("trims the search, and an empty or blank one matches everyone", async () => {
    expect(await studentNames({ query: "  okafor " })).toEqual(["Sam Okafor"]);
    expect(await studentNames({ query: "" })).toHaveLength(25);
    expect(await studentNames({ query: "   " })).toHaveLength(25);
  });

  it("counts and pages only the students the search matches", async () => {
    const page = await api.listStudents(studentOptions({ query: "zzz" }));
    expect(page).toEqual({
      items: [],
      total: 0,
      page: 1,
      pageCount: 1,
      pageSize: 10,
    });
    // "a" is in 23 of the names (not Mei Lin or Chloé Dubois): three pages.
    const a = await api.listStudents(studentOptions({ query: "a" }));
    const withA = NEWEST_STUDENTS.filter((n) => n.toLowerCase().includes("a"));
    expect(a.total).toBe(23);
    expect(withA).toHaveLength(23);
    expect(a.pageCount).toBe(3);
    expect(await studentNames({ query: "a" })).toEqual(withA);
  });

  it("compares names ignoring case and accents, with ties newest first", async () => {
    api.resetMockAccounts();
    let t = NOW;
    for (const name of ["bob", "Émile", "Alice", "emile", "Zed"]) {
      vi.setSystemTime((t += 1000));
      await api.signup(
        name,
        `${name.toLowerCase()}${t}@example.com`,
        "pass1234",
      );
    }
    // "emile" joined after "Émile", so it comes first in either direction.
    expect(await studentNames({ sort: "name", direction: "asc" })).toEqual([
      "Alice",
      "bob",
      "emile",
      "Émile",
      "Zed",
    ]);
    expect(await studentNames({ sort: "name", direction: "desc" })).toEqual([
      "Zed",
      "emile",
      "Émile",
      "bob",
      "Alice",
    ]);
  });

  it("lists students only, never admins", async () => {
    const admin = await api.createAdmin("grace@example.com", "pass1234");
    await api.login("boss.admin@example.com", "pass1234");
    const students = await allStudents();
    expect(students).toHaveLength(25);
    expect(students.map((s) => s.id)).not.toContain(admin.id);
    expect(students.some((s) => s.name === "Nina Ortiz")).toBe(false);
    expect(await studentNames({ query: "grace" })).toEqual(["Grace Kim"]);
  });

  it("puts a new signup first, with no average score", async () => {
    vi.setSystemTime(NOW + 1000);
    const user = await api.signup(
      "Ada Lovelace",
      "ada@example.com",
      "pass1234",
    );
    const page1 = await api.listStudents(studentOptions());
    expect(page1.total).toBe(26);
    expect(page1.items[0]).toEqual({
      id: user.id,
      name: "Ada Lovelace",
      email: "ada@example.com",
      joinedAt: NOW + 1000,
      role: "student",
      averageScore: null,
    });
    expect(page1.items[1].name).toBe("Maya Chen");
    // With no score, she sorts among the untested, newest of them.
    expect(
      (await studentNames({ sort: "score", direction: "desc" })).slice(-5),
    ).toEqual(["Ada Lovelace", ...UNTESTED]);
  });

  it("shows profile changes and drops deleted students, keeping the score by id", async () => {
    const jordan = await studentNamed("Jordan Patel");
    await api.updateProfile(jordan.id, "Jordan P.", "jp@example.com");
    expect(await api.getUser(jordan.id)).toEqual({
      ...jordan,
      name: "Jordan P.",
      email: "jp@example.com",
    });
    expect(await studentNames({ query: "jordan" })).toEqual(["Jordan P."]);

    await api.deleteAccount(jordan.id, "password123");
    expect(await api.getUser(jordan.id)).toBeNull();
    expect((await api.listStudents(studentOptions())).total).toBe(24);
  });
});

describe("listAdmins", () => {
  beforeEach(() => {
    contentApi.resetMockContent();
    seedAtNow();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("lists the admins newest joined first on one page", async () => {
    const page = await api.listAdmins(adminOptions());
    expect(page).toMatchObject({ total: 6, page: 1, pageCount: 1 });
    expect(page.items.map((a) => a.name)).toEqual(NEWEST_ADMINS);
  });

  it("sorts oldest joined first", async () => {
    expect(await adminNames({ direction: "asc" })).toEqual(
      [...NEWEST_ADMINS].reverse(),
    );
  });

  it("sorts by name A–Z and Z–A", async () => {
    const az = [
      "Daniel Park",
      "Elena Petrova",
      "Kofi Asante",
      "Marcus Reid",
      "Nina Ortiz",
      "Ruth Abernathy",
    ];
    expect(await adminNames({ sort: "name", direction: "asc" })).toEqual(az);
    expect(await adminNames({ sort: "name", direction: "desc" })).toEqual(
      [...az].reverse(),
    );
  });

  it("sorts by cards created, most or fewest first", async () => {
    // The seeded counts already run opposite to join order.
    expect(await adminNames({ sort: "cards", direction: "desc" })).toEqual([
      "Nina Ortiz",
      "Marcus Reid",
      "Elena Petrova",
      "Kofi Asante",
      "Ruth Abernathy",
      "Daniel Park",
    ]);
    expect(await adminNames({ sort: "cards", direction: "asc" })).toEqual(
      NEWEST_ADMINS,
    );
  });

  it("breaks a tie in cards newest joined first, in either direction", async () => {
    vi.setSystemTime(NOW + 1000);
    await api.createAdmin("zoe@example.com", "pass1234");
    // zoe and Daniel Park both have 0; zoe joined later.
    expect(
      (await adminNames({ sort: "cards", direction: "asc" })).slice(0, 2),
    ).toEqual(["zoe", "Daniel Park"]);
    expect(
      (await adminNames({ sort: "cards", direction: "desc" })).slice(-2),
    ).toEqual(["zoe", "Daniel Park"]);
  });

  it("searches anywhere in the name, ignoring case and spaces around it", async () => {
    expect(await adminNames({ query: " AN " })).toEqual([
      "Daniel Park",
      "Kofi Asante",
    ]);
    expect(await adminNames({ query: "petrova" })).toEqual(["Elena Petrova"]);
    expect(await adminNames({ query: "maya" })).toEqual([]);
  });

  it("lists admins only, never students", async () => {
    await api.signup("Ada Admin", "ada@example.com", "pass1234");
    const admins = await allAdmins();
    expect(admins).toHaveLength(6);
    expect(admins.every((a) => a.role === "admin")).toBe(true);
    expect(await adminNames({ query: "ada" })).toEqual([]);
  });

  it("pages 10 at a time and clamps the page", async () => {
    for (let i = 0; i < 6; i++) {
      vi.setSystemTime(NOW + (i + 1) * 1000);
      await api.createAdmin(`new${i}@example.com`, "pass1234");
    }
    const page1 = await api.listAdmins(adminOptions());
    expect(page1).toMatchObject({ total: 12, pageCount: 2, pageSize: 10 });
    expect(page1.items.map((a) => a.name).slice(0, 2)).toEqual([
      "new5",
      "new4",
    ]);
    const page2 = await api.listAdmins(adminOptions({ page: 2 }));
    expect(page2.items.map((a) => a.name)).toEqual([
      "Marcus Reid",
      "Nina Ortiz",
    ]);
    expect(await api.listAdmins(adminOptions({ page: 9 }))).toEqual(page2);
    expect(await api.listAdmins(adminOptions({ page: 0 }))).toEqual(page1);
  });

  it("gives an admin made by createAdmin 0 subjects, sets and cards created", async () => {
    vi.setSystemTime(NOW + 1000);
    const made = await api.createAdmin("grace@example.com", "pass1234");
    const [first] = (await api.listAdmins(adminOptions())).items;
    expect(first).toEqual({
      id: made.id,
      name: "grace",
      email: "grace@example.com",
      joinedAt: NOW + 1000,
      role: "admin",
      subjectsCreated: 0,
      setsCreated: 0,
      cardsCreated: 0,
    });
  });

  it("adds subjects and sets an admin creates to their seeded counts", async () => {
    const kofi = await adminNamed("Kofi Asante");
    const subject = await contentApi.createSubject(
      { name: "Go", description: "Goroutines." },
      kofi.id,
    );
    await contentApi.createSet(
      subject.id,
      { title: "Channels", description: "Send and receive." },
      kofi.id,
    );
    expect(await api.getUser(kofi.id)).toMatchObject({
      subjectsCreated: 1,
      setsCreated: 3,
      cardsCreated: 12,
    });
    // Nobody else's counts move.
    expect(await adminNamed("Ruth Abernathy")).toMatchObject({
      subjectsCreated: 0,
      setsCreated: 1,
    });
  });
});

describe("cards created", () => {
  const SUBJECT = "javascript";
  const SET = "js-scope";
  const card = { question: "Q?", answer: "A." };

  beforeEach(() => {
    contentApi.resetMockContent();
    seedAtNow();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const cardsOf = async (name: string) => (await adminNamed(name)).cardsCreated;

  it("adds each card an admin creates to their seeded count", async () => {
    const nina = await adminNamed("Nina Ortiz");
    await contentApi.createCard(SUBJECT, SET, card, nina.id);
    expect(await cardsOf("Nina Ortiz")).toBe(65);
    await contentApi.createCard(SUBJECT, SET, card, nina.id);
    expect(await cardsOf("Nina Ortiz")).toBe(66);
    expect(await api.getUser(nina.id)).toMatchObject({ cardsCreated: 66 });
    // Nobody else's count moves.
    expect(await cardsOf("Marcus Reid")).toBe(41);
  });

  it("counts cards for an admin made by createAdmin, from 0", async () => {
    const made = await api.createAdmin("grace@example.com", "pass1234");
    await contentApi.createCard(SUBJECT, SET, card, made.id);
    expect(await api.getUser(made.id)).toMatchObject({ cardsCreated: 1 });
  });

  it("counts a card created without createdBy for nobody", async () => {
    await contentApi.createCard(SUBJECT, SET, card);
    expect((await allAdmins()).map((a) => a.cardsCreated)).toEqual([
      0, 5, 12, 27, 41, 64,
    ]);
  });

  it("keeps the count when the admin's card is deleted", async () => {
    const daniel = await adminNamed("Daniel Park");
    const created = await contentApi.createCard(SUBJECT, SET, card, daniel.id);
    await contentApi.deleteCard(SUBJECT, SET, created.id);
    expect(await cardsOf("Daniel Park")).toBe(1);
  });

  it("doesn't count a card a full set refused", async () => {
    const daniel = await adminNamed("Daniel Park");
    let count = (await contentApi.listCards(SUBJECT, SET, 1)).total;
    while (count < MAX_CARDS_PER_SET) {
      await contentApi.createCard(SUBJECT, SET, card);
      count++;
    }
    await expect(
      contentApi.createCard(SUBJECT, SET, card, daniel.id),
    ).rejects.toThrow(/full/);
    expect(await cardsOf("Daniel Park")).toBe(0);
  });

  it("moves an admin up the Most cards sort as they add cards", async () => {
    const ruth = await adminNamed("Ruth Abernathy");
    for (let i = 0; i < 8; i++) {
      await contentApi.createCard(SUBJECT, SET, card, ruth.id);
    }
    // 5 + 8 = 13 passes Kofi Asante's 12.
    expect(await adminNames({ sort: "cards", direction: "desc" })).toEqual([
      "Nina Ortiz",
      "Marcus Reid",
      "Elena Petrova",
      "Ruth Abernathy",
      "Kofi Asante",
      "Daniel Park",
    ]);
  });

  it("goes back to the seeded counts when the content is reset", async () => {
    const nina = await adminNamed("Nina Ortiz");
    await contentApi.createCard(SUBJECT, SET, card, nina.id);
    contentApi.resetMockContent();
    expect(await cardsOf("Nina Ortiz")).toBe(64);
    expect(contentApi.cardsCreatedBy(nina.id)).toBe(0);
  });
});

describe("getUser", () => {
  beforeEach(() => {
    contentApi.resetMockContent();
    seedAtNow();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("finds a student by id, as the student list has them", async () => {
    const zara = await studentNamed("Zara Ahmed");
    expect(zara.averageScore).toBe(100);
    expect(await api.getUser(zara.id)).toEqual(zara);
  });

  it("finds an admin by id, as the admin list has them", async () => {
    const elena = await adminNamed("Elena Petrova");
    expect(await api.getUser(elena.id)).toEqual(elena);
    expect(elena).toMatchObject({ role: "admin", cardsCreated: 27 });

    const made = await api.createAdmin("grace@example.com", "pass1234");
    expect(await api.getUser(made.id)).toMatchObject({
      role: "admin",
      name: "grace",
      cardsCreated: 0,
    });
  });

  it("returns null for an unknown or empty id", async () => {
    expect(await api.getUser("user-404")).toBeNull();
    expect(await api.getUser("")).toBeNull();
  });
});

// ---- One student, for their profile ------------------------------------

describe("student profile calls", () => {
  beforeEach(() => {
    contentApi.resetMockContent();
    seedAtNow();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const NOT_A_STUDENT = "This student no longer exists.";

  describe("getStudentStatsFor", () => {
    it("gives a tested student's last activity, tests, answers and mastered cards", async () => {
      const sam = await studentNamed("Sam Okafor");
      expect(await api.getStudentStatsFor(sam.id)).toEqual({
        lastActiveAt: NOW - 1 * DAY_MS,
        testsTaken: 11,
        questionsAnswered: 49,
        questionsMastered: 12,
        average: 88,
      });
    });

    it("agrees with the Users list's average score", async () => {
      for (const student of await allStudents()) {
        expect((await api.getStudentStatsFor(student.id)).average).toBe(
          student.averageScore,
        );
      }
    });

    it("gives a student who only studied a last activity but no tests", async () => {
      const maya = await studentNamed("Maya Chen");
      expect(await api.getStudentStatsFor(maya.id)).toEqual({
        lastActiveAt: NOW,
        testsTaken: 0,
        questionsAnswered: 0,
        questionsMastered: 0,
        average: null,
      });
      const leila = await studentNamed("Leila Haddad");
      expect((await api.getStudentStatsFor(leila.id)).lastActiveAt).toBe(
        NOW - 4 * DAY_MS,
      );
    });

    it("gives a never-active student null and zeros", async () => {
      const lucas = await studentNamed("Lucas Moreau");
      expect(await api.getStudentStatsFor(lucas.id)).toEqual({
        lastActiveAt: null,
        testsTaken: 0,
        questionsAnswered: 0,
        questionsMastered: 0,
        average: null,
      });
    });

    it("gives a new signup no activity", async () => {
      const ada = await api.signup("Ada", "ada@example.com", "pass1234");
      expect(await api.getStudentStatsFor(ada.id)).toMatchObject({
        lastActiveAt: null,
        testsTaken: 0,
        average: null,
      });
    });

    it("refuses an admin or unknown id as a student that no longer exists", async () => {
      const nina = await adminNamed("Nina Ortiz");
      for (const id of [nina.id, "user-404", ""]) {
        const err = await errorFrom(api.getStudentStatsFor(id));
        expect(err.message).toBe(NOT_A_STUDENT);
        expect(err.field).toBeUndefined();
      }
    });
  });

  describe("listStudentTests", () => {
    it("lists a student's tests newest first with subject and set names", async () => {
      const jordan = await studentNamed("Jordan Patel");
      const page = await api.listStudentTests(jordan.id, 1);
      expect(page).toMatchObject({
        total: 6,
        page: 1,
        pageCount: 1,
        pageSize: 10,
      });
      expect(
        page.items
          .slice(0, 3)
          .map((t) => [t.subjectName, t.setTitle, t.score, t.questionCount]),
      ).toEqual([
        ["JavaScript", "Closures", 70, 4],
        ["React.js", "Hooks", 70, 6],
        ["Node.js", "Event Loop", 75, 4],
      ]);
      expect(page.items[0]).toMatchObject({
        subjectId: "javascript",
        endedAt: NOW,
      });
      const ended = page.items.map((t) => t.endedAt);
      expect(ended).toEqual([...ended].sort((a, b) => b - a));
    });

    it("names every test from the study content, never the fallbacks", async () => {
      const zara = await studentNamed("Zara Ahmed");
      const first = await api.listStudentTests(zara.id, 1);
      const all = [...first.items];
      for (let page = 2; page <= first.pageCount; page++) {
        all.push(...(await api.listStudentTests(zara.id, page)).items);
      }
      expect(all).toHaveLength(27);
      expect(all.some((t) => t.subjectName === "Unknown subject")).toBe(false);
      expect(all.some((t) => t.setTitle === "Unknown set")).toBe(false);
      expect(new Set(all.map((t) => t.id)).size).toBe(27);
    });

    it("pages ten at a time and clamps the page", async () => {
      const zara = await studentNamed("Zara Ahmed");
      const page1 = await api.listStudentTests(zara.id, 1);
      expect(page1).toMatchObject({ total: 27, pageCount: 3 });
      expect(page1.items).toHaveLength(10);
      const page3 = await api.listStudentTests(zara.id, 3);
      expect(page3.items).toHaveLength(7);
      expect(page3.items[0].endedAt).toBeLessThan(
        page1.items[page1.items.length - 1].endedAt,
      );
      expect(await api.listStudentTests(zara.id, 99)).toEqual(page3);
      expect(await api.listStudentTests(zara.id, 0)).toEqual(page1);
    });

    it("gives an empty first page to a student with no tests", async () => {
      const maya = await studentNamed("Maya Chen");
      expect(await api.listStudentTests(maya.id, 1)).toEqual({
        items: [],
        total: 0,
        page: 1,
        pageCount: 1,
        pageSize: 10,
      });
    });

    it("refuses an admin or unknown id", async () => {
      const nina = await adminNamed("Nina Ortiz");
      for (const id of [nina.id, "user-404"]) {
        const err = await errorFrom(api.listStudentTests(id, 1));
        expect(err.message).toBe(NOT_A_STUDENT);
      }
    });
  });

  describe("updateStudent", () => {
    it("saves a trimmed name and email and keeps the score", async () => {
      const jordan = await studentNamed("Jordan Patel");
      const saved = await api.updateStudent(
        jordan.id,
        "  Jordan P.  ",
        " jp@example.com ",
      );
      expect(saved).toEqual({
        ...jordan,
        name: "Jordan P.",
        email: "jp@example.com",
      });
      expect(await api.getUser(jordan.id)).toEqual(saved);
      expect((await api.login("jp@example.com", "password123")).id).toBe(
        jordan.id,
      );
    });

    it("refuses another account's email on the email field", async () => {
      const jordan = await studentNamed("Jordan Patel");
      const err = await errorFrom(
        api.updateStudent(jordan.id, "Jordan", "NINA.ORTIZ@example.com"),
      );
      expect(err.field).toBe("email");
      expect(await api.getUser(jordan.id)).toEqual(jordan);
    });

    it("refuses to change an admin", async () => {
      const nina = await adminNamed("Nina Ortiz");
      const err = await errorFrom(
        api.updateStudent(nina.id, "Nina", "nina@example.com"),
      );
      expect(err.message).toBe(NOT_A_STUDENT);
      expect(await api.getUser(nina.id)).toEqual(nina);
    });
  });

  describe("sendStudentPasswordReset", () => {
    it("succeeds for a student and leaves their password alone", async () => {
      const sam = await studentNamed("Sam Okafor");
      await expect(
        api.sendStudentPasswordReset(sam.id),
      ).resolves.toBeUndefined();
      expect(
        (await api.login("sam.okafor@example.com", "password123")).id,
      ).toBe(sam.id);
    });

    it("refuses an admin or unknown id", async () => {
      const nina = await adminNamed("Nina Ortiz");
      for (const id of [nina.id, "user-404"]) {
        const err = await errorFrom(api.sendStudentPasswordReset(id));
        expect(err.message).toBe(NOT_A_STUDENT);
      }
    });
  });

  describe("setStudentPassword", () => {
    it("sets a student's password without the current one, so only the new one logs in", async () => {
      const sam = await studentNamed("Sam Okafor");
      await api.setStudentPassword(sam.id, "brand-new-pass");
      expect(
        (await api.login("sam.okafor@example.com", "brand-new-pass")).id,
      ).toBe(sam.id);
      const err = await errorFrom(
        api.login("sam.okafor@example.com", "password123"),
      );
      expect(err.message).toBe("Incorrect email or password.");
    });

    it("leaves other accounts' passwords alone", async () => {
      const sam = await studentNamed("Sam Okafor");
      await api.setStudentPassword(sam.id, "brand-new-pass");
      expect(
        (await api.login("zara.ahmed@example.com", "password123")).name,
      ).toBe("Zara Ahmed");
    });

    it("refuses an admin or unknown id, changing nothing", async () => {
      const nina = await adminNamed("Nina Ortiz");
      for (const id of [nina.id, "user-404"]) {
        const err = await errorFrom(api.setStudentPassword(id, "brand-new"));
        expect(err.message).toBe(NOT_A_STUDENT);
      }
      expect(
        (await api.login("nina.ortiz@example.com", "password123")).id,
      ).toBe(nina.id);
    });
  });

  describe("deleteStudent", () => {
    it("deletes the student and their activity with the admin's password", async () => {
      const nina = await adminNamed("Nina Ortiz");
      const jordan = await studentNamed("Jordan Patel");
      await api.deleteStudent(nina.id, "password123", jordan.id);

      expect(await api.getUser(jordan.id)).toBeNull();
      expect((await api.listStudents(studentOptions())).total).toBe(24);
      expect((await errorFrom(api.getStudentStatsFor(jordan.id))).message).toBe(
        NOT_A_STUDENT,
      );
      expect(
        (await errorFrom(api.listStudentTests(jordan.id, 1))).message,
      ).toBe(NOT_A_STUDENT);
      // The email is free again, and a new account with it starts clean.
      const again = await api.signup(
        "Jordan Again",
        "jordan.patel@example.com",
        "pass1234",
      );
      expect((await api.getStudentStatsFor(again.id)).testsTaken).toBe(0);
    });

    it("refuses a wrong admin password on the password field, deleting nothing", async () => {
      const nina = await adminNamed("Nina Ortiz");
      const jordan = await studentNamed("Jordan Patel");
      const err = await errorFrom(
        api.deleteStudent(nina.id, "wrong-pass", jordan.id),
      );
      expect(err.message).toBe("That password is incorrect.");
      expect(err.field).toBe("password");
      expect(await api.getUser(jordan.id)).toEqual(jordan);
    });

    it("checks the admin's password, not the student's", async () => {
      const nina = await adminNamed("Nina Ortiz");
      const jordan = await studentNamed("Jordan Patel");
      await api.changePassword(nina.id, "password123", "nina-secret");
      const err = await errorFrom(
        api.deleteStudent(nina.id, "password123", jordan.id),
      );
      expect(err.field).toBe("password");
      await api.deleteStudent(nina.id, "nina-secret", jordan.id);
      expect(await api.getUser(jordan.id)).toBeNull();
    });

    it("refuses to delete an admin or a student already deleted", async () => {
      const nina = await adminNamed("Nina Ortiz");
      const marcus = await adminNamed("Marcus Reid");
      const err = await errorFrom(
        api.deleteStudent(nina.id, "password123", marcus.id),
      );
      expect(err.message).toBe(NOT_A_STUDENT);
      expect(await api.getUser(marcus.id)).toEqual(marcus);

      const jordan = await studentNamed("Jordan Patel");
      await api.deleteStudent(nina.id, "password123", jordan.id);
      const again = await errorFrom(
        api.deleteStudent(nina.id, "password123", jordan.id),
      );
      expect(again.message).toBe(NOT_A_STUDENT);
    });
  });
});

describe("resetPassword", () => {
  it("fails only for the expired mock token", async () => {
    await expect(api.resetPassword("abc", "pass1234")).resolves.toBeUndefined();
    const err = await errorFrom(api.resetPassword("expired", "pass1234"));
    expect(err.field).toBeUndefined();
  });
});
