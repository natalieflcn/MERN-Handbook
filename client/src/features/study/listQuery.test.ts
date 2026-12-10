import { describe, expect, it } from "vitest";
import type { FlashcardSet, Subject } from "./types";
import {
  SET_LIST_SORTS,
  SUBJECT_LIST_SORTS,
  searchSets,
  searchSubjects,
} from "./listQuery";

const card = (n: number) => ({ id: `c${n}`, question: "Q?", answer: "A." });
const cards = (n: number) => Array.from({ length: n }, (_, i) => card(i));
const set = (title: string, questions: number): FlashcardSet => ({
  id: title,
  title,
  description: "A hidden description",
  cards: cards(questions),
});
const subject = (name: string, sets: FlashcardSet[]): Subject => ({
  id: name,
  name,
  description: "A hidden description",
  sets,
});

const none = { query: "" } as const;
const names = (rows: { name: string }[]) => rows.map((r) => r.name);
const titles = (rows: { title: string }[]) => rows.map((r) => r.title);

describe("menus", () => {
  it("lists the subject sorts with name and sets keys", () => {
    expect(
      SUBJECT_LIST_SORTS.map((o) => [o.label, o.sort, o.direction]),
    ).toEqual([
      ["Name A–Z", "name", "asc"],
      ["Name Z–A", "name", "desc"],
      ["Most sets", "sets", "desc"],
      ["Fewest sets", "sets", "asc"],
    ]);
  });

  it("lists the set sorts with name and questions keys", () => {
    expect(SET_LIST_SORTS.map((o) => [o.label, o.sort, o.direction])).toEqual([
      ["Name A–Z", "name", "asc"],
      ["Name Z–A", "name", "desc"],
      ["Most questions", "questions", "desc"],
      ["Fewest questions", "questions", "asc"],
    ]);
  });
});

describe("searchSubjects", () => {
  const subjects = [
    subject("Week 10", [set("a", 1)]),
    subject("react.js", [set("a", 1), set("b", 1)]),
    subject("Week 2", [set("a", 1)]),
    subject("Node.js", [set("a", 1)]),
    subject("Zeta", []),
  ];

  it("sorts by name A–Z ignoring case, with numbers by value", () => {
    expect(
      names(
        searchSubjects(subjects, { ...none, sort: "name", direction: "asc" }),
      ),
    ).toEqual(["Node.js", "react.js", "Week 2", "Week 10", "Zeta"]);
  });

  it("sorts by name Z–A", () => {
    expect(
      names(
        searchSubjects(subjects, { ...none, sort: "name", direction: "desc" }),
      ),
    ).toEqual(["Zeta", "Week 10", "Week 2", "react.js", "Node.js"]);
  });

  it("sorts by most sets, ties by name A–Z", () => {
    expect(
      names(
        searchSubjects(subjects, { ...none, sort: "sets", direction: "desc" }),
      ),
    ).toEqual(["react.js", "Node.js", "Week 2", "Week 10", "Zeta"]);
  });

  it("sorts by fewest sets, ties still by name A–Z", () => {
    expect(
      names(
        searchSubjects(subjects, { ...none, sort: "sets", direction: "asc" }),
      ),
    ).toEqual(["Zeta", "Node.js", "Week 2", "Week 10", "react.js"]);
  });

  it("keeps names containing the query anywhere, ignoring case", () => {
    expect(
      names(
        searchSubjects(subjects, {
          query: "JS",
          sort: "name",
          direction: "asc",
        }),
      ),
    ).toEqual(["Node.js", "react.js"]);
    expect(
      names(
        searchSubjects(subjects, {
          query: "eek",
          sort: "name",
          direction: "asc",
        }),
      ),
    ).toEqual(["Week 2", "Week 10"]);
  });

  it("trims the query", () => {
    expect(
      names(
        searchSubjects(subjects, {
          query: "  zeta ",
          sort: "name",
          direction: "asc",
        }),
      ),
    ).toEqual(["Zeta"]);
  });

  it("doesn't search descriptions", () => {
    expect(
      searchSubjects(subjects, {
        query: "hidden",
        sort: "name",
        direction: "asc",
      }),
    ).toEqual([]);
  });

  it("returns nothing for an empty list", () => {
    expect(
      searchSubjects([], { query: "", sort: "name", direction: "asc" }),
    ).toEqual([]);
  });

  it("doesn't change the list it was given", () => {
    const before = [...subjects];
    searchSubjects(subjects, { query: "e", sort: "sets", direction: "desc" });
    expect(subjects).toEqual(before);
  });
});

describe("searchSets", () => {
  const sets = [
    set("Closures", 4),
    set("Week 10", 5),
    set("Variables", 5),
    set("Week 2", 1),
  ];

  it("sorts by name, which is the set's title", () => {
    expect(
      titles(searchSets(sets, { ...none, sort: "name", direction: "asc" })),
    ).toEqual(["Closures", "Variables", "Week 2", "Week 10"]);
    expect(
      titles(searchSets(sets, { ...none, sort: "name", direction: "desc" })),
    ).toEqual(["Week 10", "Week 2", "Variables", "Closures"]);
  });

  it("sorts by most questions, ties by name A–Z", () => {
    expect(
      titles(
        searchSets(sets, { ...none, sort: "questions", direction: "desc" }),
      ),
    ).toEqual(["Variables", "Week 10", "Closures", "Week 2"]);
  });

  it("sorts by fewest questions, ties still by name A–Z", () => {
    expect(
      titles(
        searchSets(sets, { ...none, sort: "questions", direction: "asc" }),
      ),
    ).toEqual(["Week 2", "Closures", "Variables", "Week 10"]);
  });

  it("filters by title, ignoring case and not looking at descriptions", () => {
    expect(
      titles(
        searchSets(sets, { query: "WEEK", sort: "name", direction: "asc" }),
      ),
    ).toEqual(["Week 2", "Week 10"]);
    expect(
      searchSets(sets, { query: "hidden", sort: "name", direction: "asc" }),
    ).toEqual([]);
  });

  it("doesn't change the list it was given", () => {
    const before = [...sets];
    searchSets(sets, { query: "", sort: "questions", direction: "asc" });
    expect(sets).toEqual(before);
  });
});
