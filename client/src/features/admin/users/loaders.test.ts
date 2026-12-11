import { beforeEach, describe, expect, it } from "vitest";
import type { LoaderFunctionArgs } from "react-router";
import * as authApi from "../../auth/mockUsersApi";
import { userLoader, usersLoader } from "./loaders";

beforeEach(() => {
  authApi.resetMockAccounts();
  authApi.seedMockUsers();
});

// What the router passes a loader: the URL's search and the route params.
function args(
  search = "",
  params: Record<string, string | undefined> = {},
): LoaderFunctionArgs {
  return {
    params,
    request: new Request(`http://localhost/admin/users${search}`),
  } as unknown as LoaderFunctionArgs;
}

// Resolves to what the loader throws, failing if it returns instead.
async function thrownBy(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (err) {
    return err;
  }
  throw new Error("Expected the loader to throw.");
}

async function expectUserNotFound(promise: Promise<unknown>) {
  const err = await thrownBy(promise);
  // `data(...)` thrown from a loader: React Router turns it into a 404
  // response, so check its status and the details RouteError shows.
  const response = err as { init?: { status?: number }; data?: unknown };
  expect(response.init?.status).toBe(404);
  expect(response.data).toEqual({
    message: "This user doesn't exist.",
    back: { to: "/admin/users", label: "Back to Users" },
  });
}

const students = { query: "", sort: "joined", direction: "desc" } as const;

describe("usersLoader", () => {
  it("sends page 1 of the students, newest joined, for a plain URL", async () => {
    const data = await usersLoader(args());
    expect(data).toEqual({
      options: { role: "students", ...students },
      students: await authApi.listStudents({ ...students, page: 1 }),
    });
    expect("students" in data && data.students).toMatchObject({
      page: 1,
      total: 25,
      pageCount: 3,
    });
  });

  it("sends page 1 of the admins for role=admins", async () => {
    const data = await usersLoader(args("?role=admins"));
    expect(data).toEqual({
      options: { role: "admins", ...students },
      admins: await authApi.listAdmins({ ...students, page: 1 }),
    });
    expect("students" in data).toBe(false);
  });

  it("searches and sorts as the URL says", async () => {
    const data = await usersLoader(args("?q=ch&sort=name"));
    expect(data.options).toEqual({
      role: "students",
      query: "ch",
      sort: "name",
      direction: "asc",
    });
    if (!("students" in data)) throw new Error("Expected students.");
    expect(data.students.items.map((s) => s.name)).toEqual([
      "Chloé Dubois",
      "Maya Chen",
      "Noah Fischer",
    ]);
  });

  it("sorts admins by cards from the URL", async () => {
    const data = await usersLoader(args("?role=admins&sort=cards&dir=asc"));
    if (!("admins" in data)) throw new Error("Expected admins.");
    expect(data.admins.items.map((a) => a.cardsCreated)).toEqual([
      0, 5, 12, 27, 41, 64,
    ]);
  });

  it("falls back to newest joined for a sort the list doesn't have", async () => {
    const data = await usersLoader(args("?role=admins&sort=score"));
    expect(data.options).toMatchObject({ sort: "joined", direction: "desc" });
    if (!("admins" in data)) throw new Error("Expected admins.");
    expect(data.admins.items[0].name).toBe("Daniel Park");
  });

  it("sends an empty first page when the search matches no one", async () => {
    const data = await usersLoader(args("?q=zzz"));
    if (!("students" in data)) throw new Error("Expected students.");
    expect(data.students).toMatchObject({
      items: [],
      total: 0,
      page: 1,
      pageCount: 1,
    });
  });

  it("sends an empty first page when there are no accounts", async () => {
    authApi.resetMockAccounts();
    const data = await usersLoader(args("?role=admins"));
    if (!("admins" in data)) throw new Error("Expected admins.");
    expect(data.admins).toMatchObject({ items: [], total: 0, page: 1 });
  });
});

describe("userLoader", () => {
  it("sends the student the URL names, with their stats and first page of tests", async () => {
    const maya = (await authApi.listStudents({ ...students, page: 1 }))
      .items[0];
    expect(await userLoader(args("", { userId: maya.id }))).toEqual({
      user: maya,
      stats: await authApi.getStudentStatsFor(maya.id),
      tests: await authApi.listStudentTests(maya.id, 1),
    });
  });

  it("sends only page 1 of a student's tests when they have more", async () => {
    const zara = (
      await authApi.listStudents({ ...students, query: "zara", page: 1 })
    ).items[0];
    const data = await userLoader(args("", { userId: zara.id }));
    if (!("stats" in data)) throw new Error("Expected a student's data.");
    expect(data.tests).toMatchObject({ page: 1, total: 27, pageCount: 3 });
    expect(data.tests.items).toHaveLength(10);
    expect(data.stats).toMatchObject({ testsTaken: 27, average: 100 });
  });

  it("sends a student with no tests an empty first page and null average", async () => {
    const maya = (await authApi.listStudents({ ...students, page: 1 }))
      .items[0];
    const data = await userLoader(args("", { userId: maya.id }));
    if (!("stats" in data)) throw new Error("Expected a student's data.");
    expect(data.tests).toMatchObject({ items: [], total: 0, page: 1 });
    expect(data.stats).toMatchObject({ testsTaken: 0, average: null });
  });

  it("sends the admin the URL names, so admins have profiles too, with no stats or tests", async () => {
    const [daniel] = (await authApi.listAdmins({ ...students, page: 1 })).items;
    expect(await userLoader(args("", { userId: daniel.id }))).toEqual({
      user: daniel,
    });

    const made = await authApi.createAdmin("grace@example.com", "pass1234");
    expect(await userLoader(args("", { userId: made.id }))).toEqual({
      user: expect.objectContaining({
        id: made.id,
        role: "admin",
        subjectsCreated: 0,
        setsCreated: 0,
        cardsCreated: 0,
      }),
    });
  });

  it("throws a 404 for a student deleted by an admin", async () => {
    const [nina] = (
      await authApi.listAdmins({ ...students, query: "nina", page: 1 })
    ).items;
    const maya = (await authApi.listStudents({ ...students, page: 1 }))
      .items[0];
    await authApi.deleteStudent(nina.id, "password123", maya.id);
    await expectUserNotFound(userLoader(args("", { userId: maya.id })));
  });

  it("throws a 404 with a link back to Users for an unknown id", async () => {
    await expectUserNotFound(userLoader(args("", { userId: "user-404" })));
  });

  it("throws a 404 when the id is missing", async () => {
    await expectUserNotFound(userLoader(args()));
  });

  it("throws a 404 for an account that was deleted", async () => {
    const maya = (await authApi.listStudents({ ...students, page: 1 }))
      .items[0];
    await authApi.deleteAccount(maya.id, "password123");
    await expectUserNotFound(userLoader(args("", { userId: maya.id })));
  });
});
