import { describe, expect, it } from "vitest";
import {
  SORT_OPTIONS,
  defaultDirection,
  parseUsersQuery,
  toSearchParams,
  type UsersQuery,
} from "./listParams";
import { sortValue } from "../../../components/ui/sortOptions";

const parse = (search: string) => parseUsersQuery(new URLSearchParams(search));
const toUrl = (q: UsersQuery) => toSearchParams(q).toString();

type StudentsQuery = Extract<UsersQuery, { role: "students" }>;
type AdminsQuery = Extract<UsersQuery, { role: "admins" }>;

const NEWEST_STUDENTS: StudentsQuery = {
  role: "students",
  query: "",
  sort: "joined",
  direction: "desc",
};
const NEWEST_ADMINS: AdminsQuery = {
  role: "admins",
  query: "",
  sort: "joined",
  direction: "desc",
};

describe("SORT_OPTIONS", () => {
  it("lists the students' sorts in menu order, newest joined first", () => {
    expect(
      SORT_OPTIONS.students.map((o) => [o.label, o.sort, o.direction]),
    ).toEqual([
      ["Newest joined", "joined", "desc"],
      ["Oldest joined", "joined", "asc"],
      ["Name A–Z", "name", "asc"],
      ["Name Z–A", "name", "desc"],
      ["Highest score", "score", "desc"],
      ["Lowest score", "score", "asc"],
    ]);
  });

  it("lists the admins' sorts the same way, with cards in place of scores", () => {
    expect(
      SORT_OPTIONS.admins.map((o) => [o.label, o.sort, o.direction]),
    ).toEqual([
      ["Newest joined", "joined", "desc"],
      ["Oldest joined", "joined", "asc"],
      ["Name A–Z", "name", "asc"],
      ["Name Z–A", "name", "desc"],
      ["Most cards", "cards", "desc"],
      ["Fewest cards", "cards", "asc"],
    ]);
  });
});

describe("defaultDirection and sortValue", () => {
  it("defaults names to A–Z and everything else to biggest or newest first", () => {
    expect(defaultDirection("name")).toBe("asc");
    expect(defaultDirection("joined")).toBe("desc");
    expect(defaultDirection("score")).toBe("desc");
    expect(defaultDirection("cards")).toBe("desc");
  });

  it("joins a sort and direction as sort:dir", () => {
    expect(sortValue("name", "asc")).toBe("name:asc");
    expect(sortValue("cards", "desc")).toBe("cards:desc");
  });
});

describe("parseUsersQuery", () => {
  it("reads an empty URL as students, no search, newest joined", () => {
    expect(parse("")).toEqual(NEWEST_STUDENTS);
  });

  it("reads role=admins as the admins list and anything else as students", () => {
    expect(parse("role=admins")).toEqual(NEWEST_ADMINS);
    for (const role of ["students", "Admins", "admin", ""]) {
      expect(parse(`role=${role}`).role).toBe("students");
    }
  });

  it("reads the search, sort and direction", () => {
    expect(parse("role=admins&q=nina&sort=cards&dir=asc")).toEqual({
      role: "admins",
      query: "nina",
      sort: "cards",
      direction: "asc",
    });
    expect(parse("q=maya%20chen&sort=name&dir=desc")).toEqual({
      role: "students",
      query: "maya chen",
      sort: "name",
      direction: "desc",
    });
  });

  it("gives a sort without dir its default direction", () => {
    expect(parse("sort=name")).toMatchObject({
      sort: "name",
      direction: "asc",
    });
    expect(parse("sort=score")).toMatchObject({
      sort: "score",
      direction: "desc",
    });
    expect(parse("role=admins&sort=cards")).toMatchObject({
      sort: "cards",
      direction: "desc",
    });
    expect(parse("dir=asc")).toMatchObject({
      sort: "joined",
      direction: "asc",
    });
  });

  it("falls back to newest joined for a sort the list doesn't have", () => {
    expect(parse("role=admins&sort=score&dir=asc")).toEqual(NEWEST_ADMINS);
    expect(parse("sort=cards&dir=asc")).toEqual(NEWEST_STUDENTS);
    expect(parse("sort=age")).toEqual(NEWEST_STUDENTS);
  });

  it("keeps the search when it falls back on the sort", () => {
    expect(parse("q=ch&sort=bogus")).toEqual({
      ...NEWEST_STUDENTS,
      query: "ch",
    });
  });
});

describe("toSearchParams", () => {
  it("leaves every default out of the URL", () => {
    expect(toUrl(NEWEST_STUDENTS)).toBe("");
    expect(toUrl({ ...NEWEST_STUDENTS, query: "   " })).toBe("");
  });

  it("puts role=admins in the URL only for admins", () => {
    expect(toUrl(NEWEST_ADMINS)).toBe("role=admins");
  });

  it("trims the search", () => {
    expect(toUrl({ ...NEWEST_STUDENTS, query: "  maya " })).toBe("q=maya");
  });

  it("leaves out dir when it matches the sort's default", () => {
    expect(toUrl({ ...NEWEST_STUDENTS, sort: "name", direction: "asc" })).toBe(
      "sort=name",
    );
    expect(
      toUrl({ ...NEWEST_STUDENTS, sort: "score", direction: "desc" }),
    ).toBe("sort=score");
    expect(toUrl({ ...NEWEST_ADMINS, sort: "cards", direction: "desc" })).toBe(
      "role=admins&sort=cards",
    );
  });

  it("puts dir in the URL when it differs from the default", () => {
    expect(toUrl({ ...NEWEST_STUDENTS, direction: "asc" })).toBe("dir=asc");
    expect(toUrl({ ...NEWEST_STUDENTS, sort: "name", direction: "desc" })).toBe(
      "sort=name&dir=desc",
    );
    expect(
      toUrl({
        role: "admins",
        query: "an",
        sort: "cards",
        direction: "asc",
      }),
    ).toBe("role=admins&q=an&sort=cards&dir=asc");
  });

  it("reads back the same options for every menu choice, in both lists", () => {
    for (const role of ["students", "admins"] as const) {
      for (const { sort, direction } of SORT_OPTIONS[role]) {
        const q = { role, query: "a b", sort, direction } as UsersQuery;
        expect(parseUsersQuery(toSearchParams(q))).toEqual(q);
      }
    }
  });
});
