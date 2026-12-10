import { beforeEach, describe, expect, it } from "vitest";
import * as api from "./contentApi";
import { ContentError } from "./contentApi";
import {
  CONTENT_PAGE_SIZE,
  DEFAULT_SET_OPTIONS,
  DEFAULT_SUBJECT_OPTIONS,
  MAX_CARDS_PER_SET,
} from "./types";
import type { SetListOptions, SetSummary, SubjectListOptions } from "./types";
import { SUBJECTS } from "../study/data/mockStudyData";

beforeEach(() => {
  api.resetMockContent();
});

// Resolves to the ContentError a call rejects with, so tests can check its
// message and field.
async function errorFrom(promise: Promise<unknown>): Promise<ContentError> {
  try {
    await promise;
  } catch (err) {
    if (err instanceof ContentError) return err;
    throw err;
  }
  throw new Error("Expected the call to fail.");
}

const subjectInput = (name: string) => ({ name, description: "About it." });
const setInput = (title: string) => ({ title, description: "About it." });
const cardInput = (n: number) => ({
  question: `Question ${n}?`,
  answer: `Answer ${n}.`,
});

const javascript = SUBJECTS[0];
const scope = javascript.sets[0];
const closures = javascript.sets[1];
const cardTotal = (subject: (typeof SUBJECTS)[number]) =>
  subject.sets.reduce((sum, set) => sum + set.cards.length, 0);

// Lists come back by name (title for sets) A–Z, ignoring case, numbers by
// value, by default.
function alphabetical<T>(rows: readonly T[], name: (row: T) => string): T[] {
  return [...rows].sort((a, b) =>
    name(a).localeCompare(name(b), undefined, {
      sensitivity: "base",
      numeric: true,
    }),
  );
}
const seededSubjects = alphabetical(SUBJECTS, (s) => s.name);
const setsOf = (subject: (typeof SUBJECTS)[number]) =>
  alphabetical(subject.sets, (s) => s.title);

// A set's summary by its id (lookups by id are gone from the API, so this
// walks the subject's pages of sets).
async function setById(
  subjectId: string,
  setId: string,
): Promise<SetSummary | undefined> {
  const first = await api.listSets(subjectId, 1);
  const all = [...first.items];
  for (let page = 2; page <= first.pageCount; page++) {
    all.push(...(await api.listSets(subjectId, page)).items);
  }
  return all.find((set) => set.id === setId);
}

const cardCount = async (subjectId: string, setId: string) =>
  (await api.listCards(subjectId, setId, 1)).total;

// Adds subjects named "Extra 1", "Extra 2", … until there are `total`.
async function growSubjectsTo(total: number) {
  let count = (await api.listSubjects(1)).total;
  while (count < total) {
    count++;
    await api.createSubject(subjectInput(`Extra ${count - SUBJECTS.length}`));
  }
}

// Adds cards to a set until it holds `total`.
async function fillSet(subjectId: string, setId: string, total: number) {
  let count = await cardCount(subjectId, setId);
  while (count < total) {
    await api.createCard(subjectId, setId, cardInput(count + 1));
    count = await cardCount(subjectId, setId);
  }
}

describe("constants", () => {
  it("caps a set at 30 cards and shows 10 rows per page", () => {
    expect(MAX_CARDS_PER_SET).toBe(30);
    expect(CONTENT_PAGE_SIZE).toBe(10);
  });
});

describe("pagination", () => {
  it("returns one page with the total, page count and page size", async () => {
    const page = await api.listSubjects(1);
    expect(page).toMatchObject({
      total: SUBJECTS.length,
      page: 1,
      pageCount: 1,
      pageSize: 10,
    });
    expect(page.items).toHaveLength(SUBJECTS.length);
  });

  it("fits exactly 10 rows on one page and starts a second page at 11", async () => {
    await growSubjectsTo(10);
    expect(await api.listSubjects(1)).toMatchObject({
      total: 10,
      pageCount: 1,
    });

    await growSubjectsTo(11);
    const first = await api.listSubjects(1);
    expect(first).toMatchObject({ total: 11, page: 1, pageCount: 2 });
    expect(first.items).toHaveLength(10);

    const second = await api.listSubjects(2);
    expect(second).toMatchObject({ total: 11, page: 2, pageCount: 2 });
    // Extra 1–7, then the seeded subjects A–Z: SQL comes last.
    expect(second.items.map((s) => s.name)).toEqual(["SQL"]);
  });

  it("gives page 1 for a page below 1 or not a number", async () => {
    await growSubjectsTo(12);
    for (const page of [0, -1, -50, Number.NaN]) {
      const result = await api.listSubjects(page);
      expect(result.page).toBe(1);
      expect(result.items[0].name).toBe("Extra 1");
    }
  });

  it("gives the last page for a page past the end", async () => {
    await growSubjectsTo(12);
    for (const page of [3, 99, Number.POSITIVE_INFINITY]) {
      const result = await api.listSubjects(page);
      expect(result.page).toBe(2);
      expect(result.items.map((s) => s.name)).toEqual(["React.js", "SQL"]);
    }
  });

  it("gives page 1 of 1 for an empty list, whatever page is asked for", async () => {
    const subject = await api.createSubject(subjectInput("Go"));
    for (const page of [1, 0, 5]) {
      expect(await api.listSets(subject.id, page)).toEqual({
        items: [],
        total: 0,
        page: 1,
        pageCount: 1,
        pageSize: 10,
      });
    }
  });
});

describe("seeded content", () => {
  it("keeps the Study ids for subjects and sets, with each slug equal to its id", async () => {
    const subjects = (await api.listSubjects(1)).items;
    expect(subjects.map((s) => [s.id, s.slug])).toEqual(
      seededSubjects.map((s) => [s.id, s.id]),
    );
    for (const subject of SUBJECTS) {
      const sets = (await api.listSets(subject.id, 1)).items;
      expect(sets.map((s) => [s.id, s.slug])).toEqual(
        setsOf(subject).map((s) => [s.id, s.id]),
      );
    }
  });

  it("keeps the Study card ids", async () => {
    const { items } = await api.listCards("javascript", scope.id, 1);
    expect(items.map((c) => c.id)).toEqual(scope.cards.map((c) => c.id));
  });
});

describe("listSubjects and findSubjectBySlug", () => {
  it("starts with every Study subject, all published, by name A–Z, with slugs and set and card counts", async () => {
    const { items } = await api.listSubjects(1);
    expect(items).toEqual(
      seededSubjects.map((s) => ({
        id: s.id,
        slug: s.id,
        name: s.name,
        description: s.description,
        status: "published",
        setCount: s.sets.length,
        cardCount: cardTotal(s),
      })),
    );
  });

  it("lists new subjects in name order, not at the end", async () => {
    await api.createSubject(subjectInput("Go"));
    await api.createSubject(subjectInput("Assembly"));
    const slugs = (await api.listSubjects(1)).items.map((s) => s.slug);
    expect(slugs).toEqual([
      "assembly",
      "go",
      "javascript",
      "nodejs",
      "react",
      "sql",
    ]);
  });

  it("returns a subject's summary by slug, and undefined for an unknown slug", async () => {
    expect(await api.findSubjectBySlug("javascript")).toEqual({
      id: "javascript",
      slug: "javascript",
      name: "JavaScript",
      description: javascript.description,
      status: "published",
      setCount: javascript.sets.length,
      cardCount: cardTotal(javascript),
    });
    expect(await api.findSubjectBySlug("nope")).toBeUndefined();
    expect(await api.findSubjectBySlug("")).toBeUndefined();
  });

  it("finds a new subject by its slug, not by its id", async () => {
    const go = await api.createSubject(subjectInput("Go"));
    expect(go.id).not.toBe(go.slug);
    expect(await api.findSubjectBySlug("go")).toEqual(go);
    expect(await api.findSubjectBySlug(go.id)).toBeUndefined();
  });

  it("matches slugs exactly, so a differently cased slug isn't found", async () => {
    expect(await api.findSubjectBySlug("JavaScript")).toBeUndefined();
  });

  it("hands out copies, so changing a result doesn't change the store", async () => {
    const page = await api.listSubjects(1);
    page.items[0].name = "Changed";
    page.items[0].slug = "changed";
    page.items[0].setCount = 99;
    page.items.pop();

    const one = await api.findSubjectBySlug("javascript");
    one!.status = "draft";
    one!.cardCount = 0;
    one!.slug = "other";

    expect(await api.findSubjectBySlug("javascript")).toMatchObject({
      name: "JavaScript",
      status: "published",
      setCount: javascript.sets.length,
      cardCount: cardTotal(javascript),
    });
    expect(await api.findSubjectBySlug("changed")).toBeUndefined();
    expect(await api.findSubjectBySlug("other")).toBeUndefined();
    expect((await api.listSubjects(1)).items).toHaveLength(SUBJECTS.length);
  });

  it("doesn't change the Study mock data it was seeded from", async () => {
    const before = structuredClone(SUBJECTS);
    await api.createSubject(subjectInput("Go"));
    await api.updateSubject("react", {
      name: "React",
      description: "Changed.",
      status: "draft",
    });
    await api.updateSet("javascript", closures.id, {
      ...setInput("Closures Deep Dive"),
      status: "draft",
    });
    await api.createSet("javascript", setInput("Generators"));
    await api.createCard("javascript", scope.id, cardInput(1));
    await api.updateCard("javascript", scope.id, scope.cards[0].id, {
      question: "Changed?",
      answer: "Changed.",
    });
    await api.deleteCard("javascript", scope.id, scope.cards[1].id);
    await api.deleteSet("javascript", javascript.sets[2].id);
    await api.deleteSubject("sql");
    expect(SUBJECTS).toEqual(before);
  });
});

describe("ids for new content", () => {
  it("numbers subjects, sets and cards from one shared counter starting at 1", async () => {
    const subject = await api.createSubject(subjectInput("Go"));
    const set = await api.createSet(subject.id, setInput("Basics"));
    const card = await api.createCard(subject.id, set.id, cardInput(1));
    const other = await api.createSubject(subjectInput("Rust"));
    const seededSet = await api.createSet("javascript", setInput("Generators"));
    const seededCard = await api.createCard(
      "javascript",
      scope.id,
      cardInput(2),
    );

    expect(subject.id).toBe("subject-1");
    expect(set.id).toBe("set-2");
    expect(card.id).toBe("card-3");
    expect(other.id).toBe("subject-4");
    expect(seededSet.id).toBe("set-5");
    expect(seededCard.id).toBe("card-6");
  });

  it("never reuses an id after the content is deleted", async () => {
    const go = await api.createSubject(subjectInput("Go"));
    await api.deleteSubject(go.id);
    const again = await api.createSubject(subjectInput("Go"));
    expect(again.id).toBe("subject-2");
    expect(again.slug).toBe("go");

    const card = await api.createCard("javascript", scope.id, cardInput(1));
    await api.deleteCard("javascript", scope.id, card.id);
    const next = await api.createCard("javascript", scope.id, cardInput(1));
    expect(card.id).toBe("card-3");
    expect(next.id).toBe("card-4");
  });

  it("gives every card a unique id across all sets and subjects", async () => {
    await api.deleteCard("javascript", scope.id, scope.cards[0].id);
    await api.createCard("javascript", scope.id, cardInput(1));
    await api.createCard("javascript", closures.id, cardInput(1));
    await api.createCard("react", "react-hooks", cardInput(1));
    const go = await api.createSubject(subjectInput("Go"));
    const basics = await api.createSet(go.id, setInput("Basics"));
    await api.createCard(go.id, basics.id, cardInput(1));
    await api.createCard(go.id, basics.id, cardInput(2));

    const ids: string[] = [];
    const subjects = (await api.listSubjects(1)).items;
    for (const subject of subjects) {
      for (const set of (await api.listSets(subject.id, 1)).items) {
        const cards = (await api.listCards(subject.id, set.id, 1)).items;
        ids.push(...cards.map((c) => c.id));
      }
    }
    expect(ids.length).toBeGreaterThan(cardTotal(javascript));
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("createSubject", () => {
  it("creates a trimmed draft subject with no sets and adds it to the end of the list", async () => {
    const created = await api.createSubject({
      name: "  TypeScript  ",
      description: "  Types for JavaScript.  ",
    });
    expect(created).toEqual({
      id: "subject-1",
      slug: "typescript",
      name: "TypeScript",
      description: "Types for JavaScript.",
      status: "draft",
      setCount: 0,
      cardCount: 0,
    });

    const { items } = await api.listSubjects(1);
    expect(items).toHaveLength(SUBJECTS.length + 1);
    expect(items[items.length - 1]).toEqual(created);
    expect(await api.findSubjectBySlug("typescript")).toEqual(created);
  });

  it("returns a copy of the new subject", async () => {
    const created = await api.createSubject(subjectInput("Go"));
    created.name = "Changed";
    created.slug = "changed";
    created.setCount = 5;
    expect(await api.findSubjectBySlug("go")).toMatchObject({
      name: "Go",
      setCount: 0,
    });
  });

  it("makes the slug from the name", async () => {
    expect(
      (await api.createSubject(subjectInput("Node.js & Express"))).slug,
    ).toBe("node-js-express");
    expect(
      (await api.createSubject(subjectInput("  C++ / Rust!  "))).slug,
    ).toBe("c-rust");
    expect((await api.createSubject(subjectInput("Web 3.0"))).slug).toBe(
      "web-3-0",
    );
  });

  it("falls back to the slug 'subject' when the name has no letters or digits", async () => {
    expect((await api.createSubject(subjectInput("&&&"))).slug).toBe("subject");
    expect((await api.createSubject(subjectInput("???"))).slug).toBe(
      "subject-2",
    );
    expect((await api.createSubject(subjectInput("!!!"))).slug).toBe(
      "subject-3",
    );
  });

  it("adds -2, -3 … when another subject already has the slug", async () => {
    // "React.js" is seeded with the slug "react"; "React" is a different name.
    expect((await api.createSubject(subjectInput("React"))).slug).toBe(
      "react-2",
    );
    expect((await api.createSubject(subjectInput("React!"))).slug).toBe(
      "react-3",
    );
    expect((await api.createSubject(subjectInput("SQL!"))).slug).toBe("sql-2");
  });

  it("doesn't count set slugs when picking a subject slug", async () => {
    // "js-scope" is a set's slug, not a subject's.
    expect((await api.createSubject(subjectInput("JS Scope"))).slug).toBe(
      "js-scope",
    );
  });

  it("never uses the reserved slugs 'new' and 'edit'", async () => {
    const created = await api.createSubject(subjectInput("New"));
    expect(created.slug).toBe("new-2");
    expect(created.name).toBe("New");
    expect((await api.createSubject(subjectInput("NEW!"))).slug).toBe("new-3");
    expect(await api.findSubjectBySlug("new")).toBeUndefined();

    const edit = await api.createSubject(subjectInput("Edit"));
    expect(edit.slug).toBe("edit-2");
    expect(edit.name).toBe("Edit");
    expect((await api.createSubject(subjectInput("edit?"))).slug).toBe(
      "edit-3",
    );
    expect(await api.findSubjectBySlug("edit")).toBeUndefined();
  });

  it("refuses a name already in use, ignoring case and outer spaces, under the name field", async () => {
    for (const name of ["JavaScript", "javascript", "  JAVASCRIPT  "]) {
      const err = await errorFrom(api.createSubject(subjectInput(name)));
      expect(err.message).toBe("A subject with this name already exists.");
      expect(err.field).toBe("name");
    }

    await api.createSubject(subjectInput("Go"));
    const err = await errorFrom(api.createSubject(subjectInput(" go ")));
    expect(err.field).toBe("name");

    expect((await api.listSubjects(1)).total).toBe(SUBJECTS.length + 1);
  });

  it("allows a name that only contains an existing one", async () => {
    await expect(
      api.createSubject(subjectInput("JavaScript Advanced")),
    ).resolves.toMatchObject({ slug: "javascript-advanced" });
  });
});

describe("updateSubject", () => {
  it("trims the new values, changes the status and gives a renamed subject a new slug but the same id", async () => {
    const updated = await api.updateSubject("javascript", {
      name: "  Modern JS ",
      description: "  The language.  ",
      status: "draft",
    });
    expect(updated).toEqual({
      id: "javascript",
      slug: "modern-js",
      name: "Modern JS",
      description: "The language.",
      status: "draft",
      setCount: javascript.sets.length,
      cardCount: cardTotal(javascript),
    });
    expect(await api.findSubjectBySlug("modern-js")).toEqual(updated);
    expect(await api.findSubjectBySlug("javascript")).toBeUndefined();
  });

  it("keeps the slug when the name is unchanged, even if the description and status change", async () => {
    const updated = await api.updateSubject("react", {
      name: "  React.js ",
      description: "Changed.",
      status: "draft",
    });
    expect(updated).toMatchObject({ id: "react", slug: "react" });
    expect(await api.findSubjectBySlug("react")).toMatchObject({
      description: "Changed.",
      status: "draft",
    });
  });

  it("keeps the slug after a change of case only, even when the seeded slug isn't the name's slug", async () => {
    // slugify("React.js") is "react-js", but the seeded slug is "react".
    const updated = await api.updateSubject("react", {
      ...subjectInput("REACT.JS"),
      status: "published",
    });
    expect(updated).toMatchObject({
      id: "react",
      slug: "react",
      name: "REACT.JS",
    });
    expect(await api.findSubjectBySlug("react")).toBeDefined();
    expect(await api.findSubjectBySlug("react-js")).toBeUndefined();
  });

  it("keeps the slug when only case or punctuation changes", async () => {
    const go = await api.createSubject(subjectInput("Go"));
    const renamed = await api.updateSubject(go.id, {
      ...subjectInput("GO!"),
      status: "draft",
    });
    expect(renamed).toMatchObject({ id: go.id, slug: "go", name: "GO!" });
  });

  it("keeps the subject's sets, with their ids and slugs, after a rename", async () => {
    await api.updateSubject("javascript", {
      ...subjectInput("Modern JS"),
      status: "published",
    });
    const sets = await api.listSets("javascript", 1);
    expect(sets.items.map((s) => [s.id, s.slug])).toEqual(
      setsOf(javascript).map((s) => [s.id, s.id]),
    );
    expect(sets.items.every((s) => s.subjectId === "javascript")).toBe(true);
    expect(await api.findSetBySlug("javascript", scope.id)).toMatchObject({
      id: scope.id,
      cardCount: scope.cards.length,
    });
    expect(
      await api.getCard("javascript", scope.id, scope.cards[0].id),
    ).toEqual(scope.cards[0]);
  });

  it("adds -2 when another subject has the new slug, and never uses 'new' or 'edit'", async () => {
    // "SQL!" is a different name from "SQL", but the same slug.
    const sql = await api.updateSubject("react", {
      ...subjectInput("SQL!"),
      status: "published",
    });
    expect(sql).toMatchObject({ id: "react", slug: "sql-2" });

    const renamedNew = await api.updateSubject("react", {
      ...subjectInput("New"),
      status: "published",
    });
    expect(renamedNew).toMatchObject({ id: "react", slug: "new-2" });

    const renamedEdit = await api.updateSubject("react", {
      ...subjectInput("Edit"),
      status: "published",
    });
    expect(renamedEdit).toMatchObject({ id: "react", slug: "edit-2" });
    expect(await api.findSubjectBySlug("new")).toBeUndefined();
    expect(await api.findSubjectBySlug("edit")).toBeUndefined();
  });

  it("doesn't count its own slug as taken", async () => {
    const go = await api.createSubject(subjectInput("Golang"));
    await api.updateSubject(go.id, { ...subjectInput("Go"), status: "draft" });
    // Back to the first name: "golang" is its own old slug, so it's free.
    const back = await api.updateSubject(go.id, {
      ...subjectInput("Golang"),
      status: "draft",
    });
    expect(back.slug).toBe("golang");
  });

  it("moves a renamed subject to its new place by name", async () => {
    await api.updateSubject("react", {
      name: "Aardvark",
      description: "First alphabetically.",
      status: "draft",
    });
    const { items } = await api.listSubjects(1);
    expect(items.map((s) => s.id)).toEqual([
      "react",
      "javascript",
      "nodejs",
      "sql",
    ]);
    expect(items[0].slug).toBe("aardvark");
  });

  it("can move a subject from draft to published and back to draft", async () => {
    const created = await api.createSubject(subjectInput("Go"));
    expect(created.status).toBe("draft");
    for (const status of ["published", "draft", "published"] as const) {
      await api.updateSubject(created.id, { ...subjectInput("Go"), status });
      expect((await api.findSubjectBySlug("go"))!.status).toBe(status);
    }
  });

  it("refuses a name another subject already has, under the name field", async () => {
    for (const name of ["SQL", " sql ", "REACT.JS"]) {
      const err = await errorFrom(
        api.updateSubject("javascript", {
          ...subjectInput(name),
          status: "published",
        }),
      );
      expect(err.message).toBe("A subject with this name already exists.");
      expect(err.field).toBe("name");
    }
    expect(await api.findSubjectBySlug("javascript")).toMatchObject({
      name: "JavaScript",
      slug: "javascript",
    });
  });

  it("allows keeping its own name, or changing only its case", async () => {
    await expect(
      api.updateSubject("javascript", {
        ...subjectInput("JavaScript"),
        status: "draft",
      }),
    ).resolves.toMatchObject({ name: "JavaScript", status: "draft" });
    await expect(
      api.updateSubject("javascript", {
        ...subjectInput("  JAVASCRIPT "),
        status: "draft",
      }),
    ).resolves.toMatchObject({
      id: "javascript",
      slug: "javascript",
      name: "JAVASCRIPT",
    });
  });

  it("takes the id, not the slug", async () => {
    const go = await api.createSubject(subjectInput("Go"));
    const err = await errorFrom(
      api.updateSubject("go", { ...subjectInput("Golang"), status: "draft" }),
    );
    expect(err.message).toBe("This subject no longer exists.");
    expect(await api.findSubjectBySlug("go")).toEqual(go);
  });

  it("refuses an unknown subject with a message for the whole form", async () => {
    const err = await errorFrom(
      api.updateSubject("nope", { ...subjectInput("Go"), status: "draft" }),
    );
    expect(err.message).toBe("This subject no longer exists.");
    expect(err.field).toBeUndefined();
    expect(await api.findSubjectBySlug("go")).toBeUndefined();
  });

  it("returns a copy", async () => {
    const updated = await api.updateSubject("javascript", {
      ...subjectInput("JS"),
      status: "draft",
    });
    updated.name = "Changed";
    updated.id = "changed";
    updated.slug = "changed";
    expect(await api.findSubjectBySlug("js")).toMatchObject({
      id: "javascript",
      name: "JS",
    });
  });
});

describe("deleteSubject", () => {
  it("removes the subject with its sets and their cards", async () => {
    await api.deleteSubject("javascript");
    expect(await api.findSubjectBySlug("javascript")).toBeUndefined();
    expect(await api.findSetBySlug("javascript", scope.id)).toBeUndefined();
    expect(
      await api.getCard("javascript", scope.id, scope.cards[0].id),
    ).toBeUndefined();

    const { items, total } = await api.listSubjects(1);
    expect(total).toBe(SUBJECTS.length - 1);
    expect(items.map((s) => s.id)).toEqual(["nodejs", "react", "sql"]);
  });

  it("frees the name and slug for a new subject, which gets a new id", async () => {
    await api.deleteSubject("javascript");
    const again = await api.createSubject(subjectInput("JavaScript"));
    expect(again).toMatchObject({
      id: "subject-1",
      slug: "javascript",
      setCount: 0,
    });
  });

  it("refuses an unknown subject, deleting nothing", async () => {
    const err = await errorFrom(api.deleteSubject("nope"));
    expect(err.message).toBe("This subject no longer exists.");
    expect(err.field).toBeUndefined();
    expect((await api.listSubjects(1)).total).toBe(SUBJECTS.length);
  });

  it("refuses a subject that was already deleted", async () => {
    await api.deleteSubject("sql");
    const err = await errorFrom(api.deleteSubject("sql"));
    expect(err.message).toBe("This subject no longer exists.");
  });
});

describe("listSets and findSetBySlug", () => {
  it("lists a subject's sets by title A–Z as summaries with slugs", async () => {
    const page = await api.listSets("javascript", 1);
    expect(page).toMatchObject({
      total: javascript.sets.length,
      page: 1,
      pageCount: 1,
    });
    expect(page.items).toEqual(
      setsOf(javascript).map((set) => ({
        id: set.id,
        slug: set.id,
        subjectId: "javascript",
        title: set.title,
        description: set.description,
        status: "published",
        cardCount: set.cards.length,
      })),
    );
  });

  it("pages a subject's sets ten at a time", async () => {
    for (let n = 1; n <= 9; n++) {
      await api.createSet("javascript", setInput(`Extra ${n}`));
    }
    const total = javascript.sets.length + 9;
    const second = await api.listSets("javascript", 2);
    expect(second).toMatchObject({ total, page: 2, pageCount: 2 });
    expect(second.items).toHaveLength(total - 10);
    // A–Z: Closures, Extra 1–9, then Promises & Async and Variables & Scope.
    expect(second.items.map((s) => s.title)).toEqual([
      "Promises & Async",
      "Variables & Scope",
    ]);
  });

  it("returns a set by its subject's id and its slug", async () => {
    expect(await api.findSetBySlug("javascript", scope.id)).toEqual({
      id: scope.id,
      slug: scope.id,
      subjectId: "javascript",
      title: scope.title,
      description: scope.description,
      status: "published",
      cardCount: scope.cards.length,
    });
  });

  it("returns undefined when the slug is unknown, belongs to another subject's set, or the subject is unknown", async () => {
    expect(await api.findSetBySlug("javascript", "nope")).toBeUndefined();
    expect(
      await api.findSetBySlug("javascript", "react-hooks"),
    ).toBeUndefined();
    expect(await api.findSetBySlug("nope", scope.id)).toBeUndefined();
    expect(await api.findSetBySlug("", "")).toBeUndefined();
  });

  it("takes the subject's id, not its slug", async () => {
    const go = await api.createSubject(subjectInput("Go"));
    const basics = await api.createSet(go.id, setInput("Basics"));
    expect(await api.findSetBySlug(go.id, "basics")).toEqual(basics);
    expect(await api.findSetBySlug("go", "basics")).toBeUndefined();
  });

  it("finds a new set by its slug, not by its id", async () => {
    const created = await api.createSet("javascript", setInput("Generators"));
    expect(created.id).not.toBe(created.slug);
    expect(await api.findSetBySlug("javascript", "generators")).toEqual(
      created,
    );
    expect(await api.findSetBySlug("javascript", created.id)).toBeUndefined();
  });

  it("finds the right set when two subjects have a set with the same slug", async () => {
    const inJs = await api.createSet("javascript", setInput("Basics"));
    const inSql = await api.createSet("sql", setInput("Basics"));
    expect(inJs.slug).toBe("basics");
    expect(inSql.slug).toBe("basics");
    expect(await api.findSetBySlug("javascript", "basics")).toEqual(inJs);
    expect(await api.findSetBySlug("sql", "basics")).toEqual(inSql);
  });

  it("hands out copies", async () => {
    const page = await api.listSets("javascript", 1);
    page.items[0].title = "Changed";
    page.items[0].slug = "changed";
    const one = await api.findSetBySlug("javascript", scope.id);
    one!.cardCount = 0;
    expect(await api.findSetBySlug("javascript", scope.id)).toMatchObject({
      title: scope.title,
      cardCount: scope.cards.length,
    });
    expect(await api.findSetBySlug("javascript", "changed")).toBeUndefined();
  });
});

describe("createSet", () => {
  it("adds a trimmed draft set with no cards to the subject's sets, in title order", async () => {
    const created = await api.createSet("javascript", {
      title: "  Generators ",
      description: " Yield and iterators.  ",
    });
    expect(created).toEqual({
      id: "set-1",
      slug: "generators",
      subjectId: "javascript",
      title: "Generators",
      description: "Yield and iterators.",
      status: "draft",
      cardCount: 0,
    });

    const { items } = await api.listSets("javascript", 1);
    expect(items).toHaveLength(javascript.sets.length + 1);
    // Closures, Generators, Promises & Async, Variables & Scope.
    expect(items[1]).toEqual(created);
    // The subject's count goes up; its status doesn't change.
    expect(await api.findSubjectBySlug("javascript")).toMatchObject({
      setCount: javascript.sets.length + 1,
      status: "published",
    });
  });

  it("refuses an unknown subject with a message for the whole form", async () => {
    const err = await errorFrom(api.createSet("nope", setInput("Anything")));
    expect(err.message).toBe("This subject no longer exists.");
    expect(err.field).toBeUndefined();
  });

  it("takes the subject's id, not its slug", async () => {
    await api.createSubject(subjectInput("Go"));
    const err = await errorFrom(api.createSet("go", setInput("Basics")));
    expect(err.message).toBe("This subject no longer exists.");
  });

  it("refuses a title already in that subject, ignoring case and outer spaces, under the title field", async () => {
    for (const title of ["Closures", "closures", "  CLOSURES "]) {
      const err = await errorFrom(api.createSet("javascript", setInput(title)));
      expect(err.message).toBe("JavaScript already has a set with this name.");
      expect(err.field).toBe("title");
    }
    expect((await api.listSets("javascript", 1)).total).toBe(
      javascript.sets.length,
    );
  });

  it("names the subject in the duplicate-title message", async () => {
    const err = await errorFrom(api.createSet("react", setInput("Hooks")));
    expect(err.message).toBe("React.js already has a set with this name.");
  });

  it("allows the same title in a different subject, with the same slug and no subject prefix", async () => {
    const created = await api.createSet("react", setInput("Closures"));
    expect(created.slug).toBe("closures");
  });

  it("makes the slug from the title alone, falling back to 'set'", async () => {
    expect(
      (await api.createSet("nodejs", setInput("Streams & Buffers"))).slug,
    ).toBe("streams-buffers");
    expect((await api.createSet("nodejs", setInput("???"))).slug).toBe("set");
    expect((await api.createSet("nodejs", setInput("!!!"))).slug).toBe("set-2");
  });

  it("adds -2, -3 … only when a set in the same subject has the slug", async () => {
    // "JS Scope" slugs to "js-scope", the seeded set's slug.
    expect((await api.createSet("javascript", setInput("JS Scope"))).slug).toBe(
      "js-scope-2",
    );
    expect(
      (await api.createSet("javascript", setInput("JS: Scope"))).slug,
    ).toBe("js-scope-3");
    // In another subject the slug is free.
    expect((await api.createSet("react", setInput("JS Scope"))).slug).toBe(
      "js-scope",
    );
  });

  it("lets two subjects each have a set with the slug 'basics'", async () => {
    const a = await api.createSubject(subjectInput("Go"));
    const b = await api.createSubject(subjectInput("Rust"));
    const first = await api.createSet(a.id, setInput("Basics"));
    const second = await api.createSet(b.id, setInput("Basics"));
    expect(first.slug).toBe("basics");
    expect(second.slug).toBe("basics");
    expect(first.id).not.toBe(second.id);
  });

  it("never uses the reserved slugs 'new' and 'edit'", async () => {
    expect((await api.createSet("javascript", setInput("New"))).slug).toBe(
      "new-2",
    );
    expect((await api.createSet("javascript", setInput("Edit"))).slug).toBe(
      "edit-2",
    );
    expect((await api.createSet("javascript", setInput("edit!"))).slug).toBe(
      "edit-3",
    );
    expect(await api.findSetBySlug("javascript", "new")).toBeUndefined();
    expect(await api.findSetBySlug("javascript", "edit")).toBeUndefined();
  });
});

describe("updateSet", () => {
  it("trims the new values, changes the status and gives a renamed set a slug from its new title, keeping its id", async () => {
    const updated = await api.updateSet("javascript", closures.id, {
      title: "  Closures Deep Dive ",
      description: " Where names live on. ",
      status: "draft",
    });
    expect(updated).toEqual({
      id: closures.id,
      slug: "closures-deep-dive",
      subjectId: "javascript",
      title: "Closures Deep Dive",
      description: "Where names live on.",
      status: "draft",
      cardCount: closures.cards.length,
    });
    expect(await api.findSetBySlug("javascript", "closures-deep-dive")).toEqual(
      updated,
    );
    expect(await api.findSetBySlug("javascript", closures.id)).toBeUndefined();
    // Still first by title, with its cards, still under its id.
    expect((await api.listSets("javascript", 1)).items[0]).toEqual(updated);
    expect((await api.listCards("javascript", closures.id, 1)).items).toEqual(
      closures.cards,
    );
  });

  it("keeps the slug when the title is unchanged, even if the description and status change", async () => {
    const updated = await api.updateSet("javascript", scope.id, {
      title: ` ${scope.title}  `,
      description: "Changed.",
      status: "draft",
    });
    expect(updated).toMatchObject({
      id: scope.id,
      slug: scope.id,
      description: "Changed.",
      status: "draft",
    });
    expect(await api.findSetBySlug("javascript", scope.id)).toEqual(updated);
  });

  it("keeps a seeded set's slug after a change of case only", async () => {
    // slugify("Variables & Scope") is "variables-scope"; the seeded slug is
    // "js-scope".
    const updated = await api.updateSet("javascript", scope.id, {
      ...setInput("VARIABLES & SCOPE"),
      status: "published",
    });
    expect(updated).toMatchObject({
      id: "js-scope",
      slug: "js-scope",
      title: "VARIABLES & SCOPE",
    });
    expect(
      await api.findSetBySlug("javascript", "variables-scope"),
    ).toBeUndefined();
  });

  it("keeps the slug when the new title slugs the same, and doesn't count itself as taken", async () => {
    const created = await api.createSet("javascript", setInput("Generators"));
    const renamed = await api.updateSet("javascript", created.id, {
      ...setInput("Generators!"),
      status: "draft",
    });
    expect(renamed).toMatchObject({ id: created.id, slug: "generators" });

    await api.updateSet("javascript", created.id, {
      ...setInput("Iterators"),
      status: "draft",
    });
    const back = await api.updateSet("javascript", created.id, {
      ...setInput("Generators"),
      status: "draft",
    });
    expect(back.slug).toBe("generators");
  });

  it("adds -2 only when another set in the same subject has the new slug", async () => {
    // "JS Async" slugs to "js-async", the seeded slug of "Promises & Async".
    const renamed = await api.updateSet("javascript", scope.id, {
      ...setInput("JS Async"),
      status: "published",
    });
    expect(renamed).toMatchObject({ id: scope.id, slug: "js-async-2" });

    // "react-hooks" belongs to a set in React.js, so it's free in JavaScript.
    const hooks = await api.updateSet("javascript", closures.id, {
      ...setInput("React Hooks"),
      status: "published",
    });
    expect(hooks.slug).toBe("react-hooks");
    expect(await api.findSetBySlug("react", "react-hooks")).toMatchObject({
      title: "Hooks",
    });
  });

  it("never uses 'new' or 'edit' for a renamed set", async () => {
    const renamed = await api.updateSet("javascript", scope.id, {
      ...setInput("New"),
      status: "published",
    });
    expect(renamed.slug).toBe("new-2");
    const again = await api.updateSet("javascript", scope.id, {
      ...setInput("Edit"),
      status: "published",
    });
    expect(again.slug).toBe("edit-2");
  });

  it("refuses a title another set in the subject has, under the title field", async () => {
    const err = await errorFrom(
      api.updateSet("javascript", scope.id, {
        ...setInput(" closures "),
        status: "published",
      }),
    );
    expect(err.message).toBe("JavaScript already has a set with this name.");
    expect(err.field).toBe("title");
    expect(await api.findSetBySlug("javascript", scope.id)).toMatchObject({
      title: scope.title,
    });
  });

  it("allows its own title in different case, and a title used in another subject", async () => {
    const upper = await api.updateSet("javascript", scope.id, {
      ...setInput(scope.title.toUpperCase()),
      status: "published",
    });
    expect(upper.title).toBe(scope.title.toUpperCase());

    const hooks = await api.updateSet("javascript", upper.id, {
      ...setInput("Hooks"),
      status: "published",
    });
    expect(hooks).toMatchObject({
      id: scope.id,
      slug: "hooks",
      title: "Hooks",
    });
    expect(await api.findSetBySlug("react", "react-hooks")).toMatchObject({
      title: "Hooks",
    });
  });

  it("refuses a missing set or subject with a message for the whole form", async () => {
    const missingSet = await errorFrom(
      api.updateSet("javascript", "nope", {
        ...setInput("X"),
        status: "draft",
      }),
    );
    expect(missingSet.message).toBe("This set no longer exists.");
    expect(missingSet.field).toBeUndefined();

    const otherSubject = await errorFrom(
      api.updateSet("javascript", "react-hooks", {
        ...setInput("X"),
        status: "draft",
      }),
    );
    expect(otherSubject.message).toBe("This set no longer exists.");

    const missingSubject = await errorFrom(
      api.updateSet("nope", scope.id, { ...setInput("X"), status: "draft" }),
    );
    expect(missingSubject.message).toBe("This subject no longer exists.");
  });

  it("takes the set's id, not its slug", async () => {
    await api.createSet("javascript", setInput("Generators"));
    const err = await errorFrom(
      api.updateSet("javascript", "generators", {
        ...setInput("Iterators"),
        status: "draft",
      }),
    );
    expect(err.message).toBe("This set no longer exists.");
  });
});

describe("deleteSet", () => {
  it("removes the set and its cards, and the subject's counts drop", async () => {
    await api.deleteSet("javascript", scope.id);
    expect(await api.findSetBySlug("javascript", scope.id)).toBeUndefined();
    expect(
      await api.getCard("javascript", scope.id, scope.cards[0].id),
    ).toBeUndefined();
    expect(
      (await api.listSets("javascript", 1)).items.map((s) => s.id),
    ).toEqual(javascript.sets.slice(1).map((s) => s.id));
    expect(await api.findSubjectBySlug("javascript")).toMatchObject({
      setCount: javascript.sets.length - 1,
      cardCount: cardTotal(javascript) - scope.cards.length,
    });
  });

  it("frees the slug for a new set in that subject", async () => {
    await api.deleteSet("javascript", closures.id);
    const again = await api.createSet("javascript", setInput("JS Closures"));
    expect(again.slug).toBe("js-closures");
  });

  it("refuses a missing set, deleting nothing", async () => {
    const err = await errorFrom(api.deleteSet("javascript", "nope"));
    expect(err.message).toBe("This set no longer exists.");
    expect(err.field).toBeUndefined();

    const other = await errorFrom(api.deleteSet("javascript", "react-hooks"));
    expect(other.message).toBe("This set no longer exists.");
    expect(await api.findSetBySlug("react", "react-hooks")).toBeDefined();
    expect((await api.listSets("javascript", 1)).total).toBe(
      javascript.sets.length,
    );
  });
});

describe("cards", () => {
  it("lists a set's cards in order, a page at a time", async () => {
    const page = await api.listCards("javascript", scope.id, 1);
    expect(page).toMatchObject({
      total: scope.cards.length,
      page: 1,
      pageCount: 1,
    });
    expect(page.items).toEqual(scope.cards);

    await fillSet("javascript", scope.id, 30);
    const third = await api.listCards("javascript", scope.id, 3);
    expect(third).toMatchObject({ total: 30, page: 3, pageCount: 3 });
    expect(third.items).toHaveLength(10);
    expect(third.items[9].question).toBe("Question 30?");
  });

  it("returns a card by id, and undefined when it's missing", async () => {
    expect(
      await api.getCard("javascript", scope.id, scope.cards[0].id),
    ).toEqual(scope.cards[0]);
    expect(await api.getCard("javascript", scope.id, "nope")).toBeUndefined();
    // A real card, but in another set.
    expect(
      await api.getCard("javascript", scope.id, javascript.sets[1].cards[0].id),
    ).toBeUndefined();
    expect(
      await api.getCard("javascript", "nope", scope.cards[0].id),
    ).toBeUndefined();
  });

  it("adds a trimmed card with a counter id to the end of the set", async () => {
    const card = await api.createCard("javascript", scope.id, {
      question: "  What is hoisting? ",
      answer: "  Declarations move up.  ",
    });
    expect(card).toEqual({
      id: "card-1",
      question: "What is hoisting?",
      answer: "Declarations move up.",
    });

    const { items } = await api.listCards("javascript", scope.id, 1);
    expect(items[items.length - 1]).toEqual(card);
    expect(await api.getCard("javascript", scope.id, card.id)).toEqual(card);
    expect(await cardCount("javascript", scope.id)).toBe(
      scope.cards.length + 1,
    );
    expect((await api.findSubjectBySlug("javascript"))!.cardCount).toBe(
      cardTotal(javascript) + 1,
    );
  });

  it("finds a card only in the set it was added to", async () => {
    const card = await api.createCard("javascript", scope.id, cardInput(1));
    expect(
      await api.getCard("javascript", closures.id, card.id),
    ).toBeUndefined();
  });

  it("keeps card ids unique within the set, even after deleting cards", async () => {
    await api.deleteCard("javascript", scope.id, scope.cards[0].id);
    await api.createCard("javascript", scope.id, cardInput(1));
    await api.deleteCard("javascript", scope.id, scope.cards[2].id);
    await api.createCard("javascript", scope.id, cardInput(2));
    await api.createCard("javascript", scope.id, cardInput(3));
    const ids = (await api.listCards("javascript", scope.id, 1)).items.map(
      (c) => c.id,
    );
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("refuses a card for a set already holding 30, with a message for the whole form", async () => {
    await fillSet("javascript", scope.id, 29);
    await expect(
      api.createCard("javascript", scope.id, cardInput(30)),
    ).resolves.toBeDefined();

    const err = await errorFrom(
      api.createCard("javascript", scope.id, cardInput(31)),
    );
    expect(err.message).toBe("This set is full. A set holds at most 30 cards.");
    expect(err.field).toBeUndefined();
    expect(await cardCount("javascript", scope.id)).toBe(30);
  });

  it("takes a card again once a full set has one deleted", async () => {
    await fillSet("javascript", scope.id, 30);
    await api.deleteCard("javascript", scope.id, scope.cards[0].id);
    await expect(
      api.createCard("javascript", scope.id, cardInput(31)),
    ).resolves.toBeDefined();
    expect(await cardCount("javascript", scope.id)).toBe(30);
  });

  it("refuses a card for a missing set", async () => {
    const err = await errorFrom(
      api.createCard("javascript", "nope", cardInput(1)),
    );
    expect(err.message).toBe("This set no longer exists.");
  });

  it("updates a card's question and answer, trimmed, in place", async () => {
    const target = scope.cards[1];
    const updated = await api.updateCard("javascript", scope.id, target.id, {
      question: "  New question? ",
      answer: " New answer.  ",
    });
    expect(updated).toEqual({
      id: target.id,
      question: "New question?",
      answer: "New answer.",
    });
    const { items } = await api.listCards("javascript", scope.id, 1);
    expect(items[1]).toEqual(updated);
    expect(items).toHaveLength(scope.cards.length);
  });

  it("deletes a card, keeping the others in order", async () => {
    await api.deleteCard("javascript", scope.id, scope.cards[1].id);
    const { items } = await api.listCards("javascript", scope.id, 1);
    expect(items.map((c) => c.id)).toEqual(
      scope.cards.filter((_, i) => i !== 1).map((c) => c.id),
    );
  });

  it("keeps a set's cards reachable by the set's id after the set and subject are renamed", async () => {
    await api.updateSubject("javascript", {
      ...subjectInput("Modern JS"),
      status: "published",
    });
    await api.updateSet("javascript", scope.id, {
      ...setInput("Scope"),
      status: "published",
    });
    const card = await api.createCard("javascript", scope.id, cardInput(1));
    expect(await api.getCard("javascript", scope.id, card.id)).toEqual(card);
    expect(await cardCount("javascript", scope.id)).toBe(
      scope.cards.length + 1,
    );
  });

  it("refuses to change or delete a missing card", async () => {
    const update = await errorFrom(
      api.updateCard("javascript", scope.id, "nope", cardInput(1)),
    );
    expect(update.message).toBe("This card no longer exists.");
    expect(update.field).toBeUndefined();

    const del = await errorFrom(api.deleteCard("javascript", scope.id, "nope"));
    expect(del.message).toBe("This card no longer exists.");
    expect(await cardCount("javascript", scope.id)).toBe(scope.cards.length);
  });

  it("hands out copies", async () => {
    const page = await api.listCards("javascript", scope.id, 1);
    page.items[0].question = "Changed";
    const one = await api.getCard("javascript", scope.id, scope.cards[1].id);
    one!.answer = "Changed";
    const created = await api.createCard("javascript", scope.id, cardInput(1));
    created.question = "Changed";
    const updated = await api.updateCard(
      "javascript",
      scope.id,
      scope.cards[2].id,
      cardInput(2),
    );
    updated.answer = "Changed";

    const { items } = await api.listCards("javascript", scope.id, 1);
    expect(items[0].question).toBe(scope.cards[0].question);
    expect(items[1].answer).toBe(scope.cards[1].answer);
    expect(items[2].answer).toBe("Answer 2.");
    expect(items[items.length - 1].question).toBe("Question 1?");
  });
});

describe("resetMockContent", () => {
  it("brings back the seeded content after creating, changing and deleting", async () => {
    await api.createSubject(subjectInput("Go"));
    await api.createSet("javascript", setInput("Generators"));
    await api.updateSubject("react", {
      ...subjectInput("React"),
      status: "draft",
    });
    await api.updateSet("javascript", scope.id, {
      ...setInput("Scope"),
      status: "draft",
    });
    await api.deleteSubject("sql");
    await api.createCard("javascript", scope.id, cardInput(1));
    api.resetMockContent();

    expect(await api.findSubjectBySlug("go")).toBeUndefined();
    expect(await api.findSubjectBySlug("sql")).toBeDefined();
    expect(await api.findSubjectBySlug("react")).toMatchObject({
      name: "React.js",
      status: "published",
    });
    expect(await api.findSubjectBySlug("javascript")).toMatchObject({
      setCount: javascript.sets.length,
      cardCount: cardTotal(javascript),
    });
    expect(await api.findSetBySlug("javascript", scope.id)).toMatchObject({
      title: scope.title,
      status: "published",
    });
    expect(await setById("javascript", scope.id)).toMatchObject({
      slug: scope.id,
    });
  });

  it("starts the id counter at 1 again", async () => {
    await api.createSubject(subjectInput("Go"));
    await api.createSubject(subjectInput("Rust"));
    api.resetMockContent();
    const subject = await api.createSubject(subjectInput("Go"));
    const set = await api.createSet(subject.id, setInput("Basics"));
    const card = await api.createCard(subject.id, set.id, cardInput(1));
    expect([subject.id, set.id, card.id]).toEqual([
      "subject-1",
      "set-2",
      "card-3",
    ]);
  });
});

describe("ContentError", () => {
  it("is an Error with a name, a message and an optional field", () => {
    const withField = new ContentError("Bad.", "name");
    expect(withField).toBeInstanceOf(Error);
    expect(withField.name).toBe("ContentError");
    expect(withField.message).toBe("Bad.");
    expect(withField.field).toBe("name");
    expect(new ContentError("Bad.").field).toBeUndefined();
  });
});

// Options for a search with the default sort.
const subjectSearch = (query: string): SubjectListOptions => ({
  ...DEFAULT_SUBJECT_OPTIONS,
  query,
});
const setSearch = (query: string): SetListOptions => ({
  ...DEFAULT_SET_OPTIONS,
  query,
});

describe("searching subjects", () => {
  const names = async (page: number, query: string) =>
    (await api.listSubjects(page, subjectSearch(query))).items.map(
      (s) => s.name,
    );

  it("lists every subject for an empty query or one of only spaces", async () => {
    const all = await api.listSubjects(1);
    expect(all.total).toBe(SUBJECTS.length);
    expect(await api.listSubjects(1, subjectSearch(""))).toEqual(all);
    expect(await api.listSubjects(1, subjectSearch("   "))).toEqual(all);
  });

  it("matches anywhere in the name, ignoring case", async () => {
    expect(await names(1, "js")).toEqual(["Node.js", "React.js"]);
    expect(await names(1, "SCRIPT")).toEqual(["JavaScript"]);
    expect(await names(1, "Ql")).toEqual(["SQL"]);
  });

  it("trims spaces around the query", async () => {
    expect(await names(1, "  react  ")).toEqual(["React.js"]);
  });

  it("doesn't trim or split spaces inside the query", async () => {
    await api.createSubject(subjectInput("System Design"));
    expect(await names(1, "system design")).toEqual(["System Design"]);
    expect(await names(1, "system  design")).toEqual([]);
  });

  it("doesn't search descriptions", async () => {
    // "closures" and "hooks" are only in descriptions.
    expect(await names(1, "closures")).toEqual([]);
    expect(await names(1, "hooks")).toEqual([]);
  });

  it("gives an empty page 1 of 1 when nothing matches", async () => {
    expect(await api.listSubjects(1, subjectSearch("cobol"))).toEqual({
      items: [],
      total: 0,
      page: 1,
      pageCount: 1,
      pageSize: 10,
    });
  });

  it("counts and pages the matches, not every subject", async () => {
    // 12 extras match "extra"; the 4 seeded subjects don't.
    await growSubjectsTo(SUBJECTS.length + 12);
    const first = await api.listSubjects(1, subjectSearch("extra"));
    expect(first).toMatchObject({ total: 12, page: 1, pageCount: 2 });
    expect(first.items).toHaveLength(10);

    const second = await api.listSubjects(2, subjectSearch("EXTRA"));
    expect(second).toMatchObject({ total: 12, page: 2, pageCount: 2 });
    expect(second.items).toHaveLength(2);

    // Every match once across the two pages, and nothing else.
    const seen = [...first.items, ...second.items].map((s) => s.name);
    expect([...seen].sort()).toEqual(
      Array.from({ length: 12 }, (_, i) => `Extra ${i + 1}`).sort(),
    );
  });

  it("clamps a page past the end of the matches", async () => {
    await growSubjectsTo(SUBJECTS.length + 12);
    // "extra 1" matches Extra 1, 10, 11 and 12: one page.
    const result = await api.listSubjects(3, subjectSearch("extra 1"));
    expect(result).toMatchObject({ total: 4, page: 1, pageCount: 1 });
    expect(result.items.map((s) => s.name)).toEqual([
      "Extra 1",
      "Extra 10",
      "Extra 11",
      "Extra 12",
    ]);
  });

  it("finds drafts as well as published subjects", async () => {
    await api.createSubject(subjectInput("Go"));
    const [go] = (await api.listSubjects(1, subjectSearch("go"))).items;
    expect(go).toMatchObject({ name: "Go", status: "draft" });
  });
});

describe("sorting subjects", () => {
  const sorted = async (
    sort: SubjectListOptions["sort"],
    direction: SubjectListOptions["direction"],
    query = "",
  ) =>
    (await api.listSubjects(1, { query, sort, direction })).items.map(
      (s) => s.name,
    );

  it("lists subjects by name A–Z by default", async () => {
    expect(DEFAULT_SUBJECT_OPTIONS).toEqual({
      query: "",
      sort: "name",
      direction: "asc",
    });
    expect((await api.listSubjects(1)).items.map((s) => s.name)).toEqual([
      "JavaScript",
      "Node.js",
      "React.js",
      "SQL",
    ]);
  });

  it("sorts names ignoring case, either way", async () => {
    await api.createSubject(subjectInput("algorithms"));
    expect(await sorted("name", "asc")).toEqual([
      "algorithms",
      "JavaScript",
      "Node.js",
      "React.js",
      "SQL",
    ]);
    expect(await sorted("name", "desc")).toEqual([
      "SQL",
      "React.js",
      "Node.js",
      "JavaScript",
      "algorithms",
    ]);
  });

  it("sorts by number of sets, breaking ties by name A–Z in both directions", async () => {
    // JavaScript 3, React.js 2, Node.js 1, SQL 1.
    expect(await sorted("sets", "desc")).toEqual([
      "JavaScript",
      "React.js",
      "Node.js",
      "SQL",
    ]);
    expect(await sorted("sets", "asc")).toEqual([
      "Node.js",
      "SQL",
      "React.js",
      "JavaScript",
    ]);
  });

  it("searches first, then sorts the matches", async () => {
    expect(await sorted("name", "desc", "JS")).toEqual(["React.js", "Node.js"]);
    expect(await sorted("sets", "asc", "js")).toEqual(["Node.js", "React.js"]);
  });

  it("sorts before paging, so page 2 continues the order", async () => {
    await growSubjectsTo(SUBJECTS.length + 12);
    const options: SubjectListOptions = {
      query: "",
      sort: "name",
      direction: "desc",
    };
    const first = (await api.listSubjects(1, options)).items.map((s) => s.name);
    const second = (await api.listSubjects(2, options)).items.map(
      (s) => s.name,
    );
    expect(first.slice(0, 3)).toEqual(["SQL", "React.js", "Node.js"]);
    expect(second[second.length - 1]).toBe("Extra 1");
    expect(first.length + second.length).toBe(SUBJECTS.length + 12);
  });
});

describe("searching sets", () => {
  const titles = async (subjectId: string, page: number, query: string) =>
    (await api.listSets(subjectId, page, setSearch(query))).items.map(
      (s) => s.title,
    );

  it("lists every set of the subject for an empty query", async () => {
    const all = await api.listSets("javascript", 1);
    expect(all.total).toBe(javascript.sets.length);
    expect(await api.listSets("javascript", 1, setSearch(""))).toEqual(all);
    expect(await api.listSets("javascript", 1, setSearch("  "))).toEqual(all);
  });

  it("matches anywhere in the title, ignoring case, after trimming", async () => {
    expect(await titles("javascript", 1, "ASYNC")).toEqual([
      "Promises & Async",
    ]);
    expect(await titles("javascript", 1, " & ")).toEqual([
      "Promises & Async",
      "Variables & Scope",
    ]);
    expect(await titles("javascript", 1, "  clos ")).toEqual(["Closures"]);
  });

  it("searches only the given subject's sets", async () => {
    // Hooks is a React.js set.
    expect(await titles("javascript", 1, "hooks")).toEqual([]);
    expect(await titles("react", 1, "hooks")).toEqual(["Hooks"]);
  });

  it("doesn't search descriptions", async () => {
    // From the Closures and Variables & Scope descriptions.
    expect(await titles("javascript", 1, "remember")).toEqual([]);
    expect(await titles("javascript", 1, "hoisting")).toEqual([]);
  });

  it("counts and pages the matches", async () => {
    for (let n = 1; n <= 11; n++) {
      await api.createSet("javascript", setInput(`Extra ${n}`));
    }
    const first = await api.listSets("javascript", 1, setSearch("extra"));
    expect(first).toMatchObject({ total: 11, page: 1, pageCount: 2 });
    expect(first.items).toHaveLength(10);
    const second = await api.listSets("javascript", 2, setSearch("extra"));
    expect(second).toMatchObject({ total: 11, page: 2, pageCount: 2 });
    expect(second.items).toHaveLength(1);
    const seen = [...first.items, ...second.items].map((s) => s.title);
    expect(new Set(seen).size).toBe(11);
    expect(seen.every((title) => title.startsWith("Extra "))).toBe(true);
  });

  it("gives an empty page 1 of 1 when nothing matches", async () => {
    expect(await api.listSets("javascript", 2, setSearch("nope"))).toEqual({
      items: [],
      total: 0,
      page: 1,
      pageCount: 1,
      pageSize: 10,
    });
  });
});

describe("sorting sets", () => {
  const sorted = async (
    sort: SetListOptions["sort"],
    direction: SetListOptions["direction"],
    query = "",
  ) =>
    (await api.listSets("javascript", 1, { query, sort, direction })).items.map(
      (s) => s.title,
    );

  it("lists sets by title A–Z by default", async () => {
    expect(DEFAULT_SET_OPTIONS).toEqual({
      query: "",
      sort: "title",
      direction: "asc",
    });
    expect(
      (await api.listSets("javascript", 1)).items.map((s) => s.title),
    ).toEqual(["Closures", "Promises & Async", "Variables & Scope"]);
  });

  it("sorts titles Z–A, ignoring case", async () => {
    await api.createSet("javascript", setInput("arrays"));
    expect(await sorted("title", "desc")).toEqual([
      "Variables & Scope",
      "Promises & Async",
      "Closures",
      "arrays",
    ]);
  });

  it("sorts by number of cards, breaking ties by title A–Z in both directions", async () => {
    // Variables & Scope 5, Promises & Async 5, Closures 4.
    expect(await sorted("cards", "desc")).toEqual([
      "Promises & Async",
      "Variables & Scope",
      "Closures",
    ]);
    expect(await sorted("cards", "asc")).toEqual([
      "Closures",
      "Promises & Async",
      "Variables & Scope",
    ]);
  });

  it("searches first, then sorts the matches", async () => {
    expect(await sorted("title", "desc", "&")).toEqual([
      "Variables & Scope",
      "Promises & Async",
    ]);
  });
});

describe("natural name order", () => {
  const subjectNames = async (
    sort: SubjectListOptions["sort"],
    direction: SubjectListOptions["direction"],
    query = "",
  ) =>
    (await api.listSubjects(1, { query, sort, direction })).items.map(
      (s) => s.name,
    );
  const setTitles = async (
    sort: SetListOptions["sort"],
    direction: SetListOptions["direction"],
    query = "",
  ) =>
    (await api.listSets("javascript", 1, { query, sort, direction })).items.map(
      (s) => s.title,
    );

  it("sorts subjects with letters first, ignoring case, and digit runs by value", async () => {
    for (const name of ["Extra 10", "Extra 2", "arrays", "Basics"]) {
      await api.createSubject(subjectInput(name));
    }
    expect(await subjectNames("name", "asc")).toEqual([
      "arrays",
      "Basics",
      "Extra 2",
      "Extra 10",
      "JavaScript",
      "Node.js",
      "React.js",
      "SQL",
    ]);
  });

  it("sorts subjects Z–A as the exact reverse of A–Z", async () => {
    for (const name of ["Extra 10", "Extra 2", "arrays", "Basics"]) {
      await api.createSubject(subjectInput(name));
    }
    const asc = await subjectNames("name", "asc");
    expect(await subjectNames("name", "desc")).toEqual([...asc].reverse());
    expect((await subjectNames("name", "desc")).slice(-3)).toEqual([
      "Extra 2",
      "Basics",
      "arrays",
    ]);
  });

  it("orders Week 1, Week 2, Week 10 for subjects", async () => {
    for (const name of ["Week 10", "Week 2", "Week 1"]) {
      await api.createSubject(subjectInput(name));
    }
    expect(await subjectNames("name", "asc", "week")).toEqual([
      "Week 1",
      "Week 2",
      "Week 10",
    ]);
    expect(await subjectNames("name", "desc", "week")).toEqual([
      "Week 10",
      "Week 2",
      "Week 1",
    ]);
  });

  it("breaks subject ties on the number of sets by natural name A–Z in both directions", async () => {
    for (const name of ["Week 10", "Week 2", "Week 1"]) {
      await api.createSubject(subjectInput(name));
    }
    expect(await subjectNames("sets", "asc", "week")).toEqual([
      "Week 1",
      "Week 2",
      "Week 10",
    ]);
    expect(await subjectNames("sets", "desc", "week")).toEqual([
      "Week 1",
      "Week 2",
      "Week 10",
    ]);
  });

  it("still puts the count first when sorting subjects by sets", async () => {
    for (const name of ["Week 10", "Week 2", "Week 1"]) {
      await api.createSubject(subjectInput(name));
    }
    const week2 = await api.findSubjectBySlug("week-2");
    await api.createSet(week2!.id, setInput("Basics"));
    expect(await subjectNames("sets", "desc", "week")).toEqual([
      "Week 2",
      "Week 1",
      "Week 10",
    ]);
    expect(await subjectNames("sets", "asc", "week")).toEqual([
      "Week 1",
      "Week 10",
      "Week 2",
    ]);
  });

  it("sorts sets with letters first, ignoring case, and digit runs by value", async () => {
    for (const title of ["Extra 10", "Extra 2", "arrays", "Basics"]) {
      await api.createSet("javascript", setInput(title));
    }
    expect(await setTitles("title", "asc")).toEqual([
      "arrays",
      "Basics",
      "Closures",
      "Extra 2",
      "Extra 10",
      "Promises & Async",
      "Variables & Scope",
    ]);
    expect(await setTitles("title", "desc")).toEqual([
      "Variables & Scope",
      "Promises & Async",
      "Extra 10",
      "Extra 2",
      "Closures",
      "Basics",
      "arrays",
    ]);
  });

  it("orders Week 1, Week 2, Week 10 for sets, and Z–A is the exact reverse", async () => {
    for (const title of ["Week 10", "Week 2", "Week 1"]) {
      await api.createSet("javascript", setInput(title));
    }
    expect(await setTitles("title", "asc", "week")).toEqual([
      "Week 1",
      "Week 2",
      "Week 10",
    ]);
    expect(await setTitles("title", "desc", "week")).toEqual([
      "Week 10",
      "Week 2",
      "Week 1",
    ]);
  });

  it("breaks set ties on the number of cards by natural title A–Z in both directions", async () => {
    for (const title of ["Extra 10", "Extra 2", "arrays", "Basics"]) {
      await api.createSet("javascript", setInput(title));
    }
    // The four new sets have no cards; Closures has 4, the others 5.
    expect(await setTitles("cards", "asc")).toEqual([
      "arrays",
      "Basics",
      "Extra 2",
      "Extra 10",
      "Closures",
      "Promises & Async",
      "Variables & Scope",
    ]);
    expect(await setTitles("cards", "desc")).toEqual([
      "Promises & Async",
      "Variables & Scope",
      "Closures",
      "arrays",
      "Basics",
      "Extra 2",
      "Extra 10",
    ]);
  });

  it("keeps searching, totals and paging at ten per page with natural order", async () => {
    for (let n = 12; n >= 1; n--) {
      await api.createSet("javascript", setInput(`Week ${n}`));
    }
    const first = await api.listSets("javascript", 1, setSearch("week"));
    const second = await api.listSets("javascript", 2, setSearch("week"));
    expect(first).toMatchObject({ total: 12, page: 1, pageCount: 2 });
    expect(first.items.map((s) => s.title)).toEqual(
      Array.from({ length: 10 }, (_, i) => `Week ${i + 1}`),
    );
    expect(second.items.map((s) => s.title)).toEqual(["Week 11", "Week 12"]);
  });

  it("pages subjects Z–A in natural order, so page 2 holds the lowest numbers", async () => {
    await growSubjectsTo(SUBJECTS.length + 12);
    const options: SubjectListOptions = {
      query: "",
      sort: "name",
      direction: "desc",
    };
    const first = await api.listSubjects(1, options);
    const second = await api.listSubjects(2, options);
    expect(first).toMatchObject({ total: 16, page: 1, pageCount: 2 });
    expect(first.items.map((s) => s.name)).toEqual([
      "SQL",
      "React.js",
      "Node.js",
      "JavaScript",
      "Extra 12",
      "Extra 11",
      "Extra 10",
      "Extra 9",
      "Extra 8",
      "Extra 7",
    ]);
    expect(second.items.map((s) => s.name)).toEqual([
      "Extra 6",
      "Extra 5",
      "Extra 4",
      "Extra 3",
      "Extra 2",
      "Extra 1",
    ]);
  });

  it("compares each digit run by value when a name has several", async () => {
    for (const title of ["Part 10 Week 1", "Part 2 Week 10", "Part 2 Week 9"]) {
      await api.createSet("javascript", setInput(title));
    }
    expect(await setTitles("title", "asc", "part")).toEqual([
      "Part 2 Week 9",
      "Part 2 Week 10",
      "Part 10 Week 1",
    ]);
    expect(await setTitles("title", "desc", "part")).toEqual([
      "Part 10 Week 1",
      "Part 2 Week 10",
      "Part 2 Week 9",
    ]);
  });
});
