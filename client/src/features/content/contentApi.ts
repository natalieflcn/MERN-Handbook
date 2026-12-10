import { SUBJECTS } from "../study/data/mockStudyData";
import {
  CONTENT_PAGE_SIZE,
  DEFAULT_SET_OPTIONS,
  DEFAULT_SUBJECT_OPTIONS,
  MAX_CARDS_PER_SET,
  type AdminSet,
  type AdminSubject,
  type CardInput,
  type Flashcard,
  type Page,
  type SetInput,
  type SetListOptions,
  type SetSummary,
  type SetUpdate,
  type SortDirection,
  type SubjectListOptions,
  type SubjectInput,
  type SubjectSummary,
  type SubjectUpdate,
} from "./types";

// Mock content API, in the same pattern as authApi.ts: every function
// stands in for a request to the backend and is async for that reason.
// When the backend arrives, only this file changes. Each function names
// the request it stands for.
//
// Content lives in memory, seeded from the Study mock data (all
// published), so changes last until the page reloads. Study and Test
// still read SUBJECTS directly for now, so changes don't show up there yet.
//
// Lists come a page at a time (CONTENT_PAGE_SIZE rows), and the page
// number is a request parameter, never part of the page's URL.

// Thrown for a request the server would refuse. `field` names the form
// field the message belongs to (e.g. "name"); without one, the message is
// about the whole form.
export class ContentError extends Error {
  field?: string;

  constructor(message: string, field?: string) {
    super(message);
    this.name = "ContentError";
    this.field = field;
  }
}

// "new" and "edit" are pages (/admin/content/new,
// /admin/content/:subjectSlug/edit, …), so no subject or set may use them
// as a slug.
const RESERVED_SLUGS = new Set(["new", "edit"]);

// Seeded content keeps its Study ids, and its slug starts as that id, so
// the admin URLs match Study's (/study/javascript/js-scope).
function seed(): AdminSubject[] {
  return SUBJECTS.map((subject) => ({
    ...subject,
    slug: subject.id,
    status: "published",
    sets: subject.sets.map((set) => ({
      ...set,
      slug: set.id,
      status: "published",
      cards: set.cards.map((card) => ({ ...card })),
    })),
  }));
}

let subjects = seed();

// Stand-ins for the ids the database will generate: "subject-1",
// "set-1", "card-1", … They never change and are never reused.
let nextId = 1;
function newId(kind: "subject" | "set" | "card") {
  return `${kind}-${nextId++}`;
}

// A short wait on changes, so the "Saving…" states are visible in the
// browser. None in tests. Reads don't wait: no page shows a loading state
// while it navigates, so a delay there would only feel like a freeze.
const DELAY_MS = import.meta.env.MODE === "test" ? 0 : 400;

function delay() {
  return new Promise((resolve) => setTimeout(resolve, DELAY_MS));
}

// ---- Helpers ----------------------------------------------------------

// "Node.js & Express" → "node-js-express". Falls back to `fallback` when
// nothing is left (a name made only of symbols).
function slugify(text: string, fallback: string): string {
  const slug = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || fallback;
}

// The slug itself if it's free, else slug-2, slug-3, …
function uniqueSlug(slug: string, taken: Set<string>): string {
  let candidate = slug;
  for (let n = 2; taken.has(candidate) || RESERVED_SLUGS.has(candidate); n++) {
    candidate = `${slug}-${n}`;
  }
  return candidate;
}

function sameText(a: string, b: string) {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

// Page `page` of `all`, clamped to a real page (page 1 of an empty list).
// Also used by authApi's student list.
export function paginate<T>(all: T[], page: number): Page<T> {
  const pageCount = Math.max(1, Math.ceil(all.length / CONTENT_PAGE_SIZE));
  const real = Math.min(Math.max(1, Math.floor(page) || 1), pageCount);
  const start = (real - 1) * CONTENT_PAGE_SIZE;
  return {
    items: all.slice(start, start + CONTENT_PAGE_SIZE),
    total: all.length,
    page: real,
    pageCount,
    pageSize: CONTENT_PAGE_SIZE,
  };
}

function summarizeSubject(subject: AdminSubject): SubjectSummary {
  return {
    id: subject.id,
    slug: subject.slug,
    name: subject.name,
    description: subject.description,
    status: subject.status,
    setCount: subject.sets.length,
    cardCount: subject.sets.reduce((sum, set) => sum + set.cards.length, 0),
  };
}

function summarizeSet(subjectId: string, set: AdminSet): SetSummary {
  return {
    id: set.id,
    slug: set.slug,
    subjectId,
    title: set.title,
    description: set.description,
    status: set.status,
    cardCount: set.cards.length,
  };
}

// The stored objects, for changing them. A missing subject or set is a
// request the server would refuse (someone else may have deleted it).
function storedSubject(subjectId: string): AdminSubject {
  const subject = subjects.find((s) => s.id === subjectId);
  if (!subject) throw new ContentError("This subject no longer exists.");
  return subject;
}

function storedSet(subjectId: string, setId: string): AdminSet {
  const set = storedSubject(subjectId).sets.find((s) => s.id === setId);
  if (!set) throw new ContentError("This set no longer exists.");
  return set;
}

function storedCard(subjectId: string, setId: string, cardId: string) {
  const card = storedSet(subjectId, setId).cards.find((c) => c.id === cardId);
  if (!card) throw new ContentError("This card no longer exists.");
  return card;
}

// Reads return undefined for something missing, so loaders can 404.
function tryRead<T>(read: () => T): T | undefined {
  try {
    return read();
  } catch (error) {
    if (error instanceof ContentError) return undefined;
    throw error;
  }
}

function checkSubjectName(name: string, exceptId?: string) {
  if (subjects.some((s) => s.id !== exceptId && sameText(s.name, name))) {
    throw new ContentError("A subject with this name already exists.", "name");
  }
}

function checkSetTitle(
  subject: AdminSubject,
  title: string,
  exceptId?: string,
) {
  if (subject.sets.some((s) => s.id !== exceptId && sameText(s.title, title))) {
    throw new ContentError(
      `${subject.name} already has a set with this name.`,
      "title",
    );
  }
}

// A slug for `name`, unique among `siblings` (other subjects, or the
// other sets in the same subject: a set's URL is under its subject's, so
// only those need to differ).
function slugFor(
  name: string,
  fallback: string,
  siblings: { slug: string }[],
): string {
  return uniqueSlug(
    slugify(name, fallback),
    new Set(siblings.map((s) => s.slug)),
  );
}

// After a rename: a new slug only if the new name slugs differently, so
// changing just the case or punctuation ("React.js" → "REACT.JS") keeps
// the URL.
function renamedSlug(
  item: { slug: string },
  oldName: string,
  newName: string,
  fallback: string,
  siblings: { slug: string }[],
): string {
  if (slugify(oldName, fallback) === slugify(newName, fallback)) {
    return item.slug;
  }
  return slugFor(newName, fallback, siblings);
}

// ---- Subjects ---------------------------------------------------------

// Whether `text` contains the search `query`, anywhere and ignoring case
// (the backend's `ILIKE '%' || $1 || '%'`). An empty query matches all.
function matchesQuery(text: string, query: string): boolean {
  return text.toLowerCase().includes(query.trim().toLowerCase());
}

// Sorts rows by name, or by a count with ties broken by name A–Z (the
// backend's `ORDER BY set_count DESC, name ASC`). Names ignore case, and
// numbers in them sort by value (user's choice): "Week 2" before
// "Week 10". Postgres needs an ICU collation with `kn-true` for this.
function sortRows<T>(
  rows: T[],
  name: (row: T) => string,
  count: ((row: T) => number) | null,
  direction: SortDirection,
): T[] {
  const sign = direction === "asc" ? 1 : -1;
  const byName = (a: T, b: T) =>
    name(a).localeCompare(name(b), undefined, {
      sensitivity: "base",
      numeric: true,
    });
  return [...rows].sort((a, b) =>
    count ? sign * (count(a) - count(b)) || byName(a, b) : sign * byName(a, b),
  );
}

// GET /api/admin/subjects?page=N&query=…&sort=…&direction=…
// `query` narrows the list to subjects whose name contains it; `sort`
// orders it by name or by number of sets.
export async function listSubjects(
  page: number,
  options: SubjectListOptions = DEFAULT_SUBJECT_OPTIONS,
): Promise<Page<SubjectSummary>> {
  const matches = subjects
    .filter((subject) => matchesQuery(subject.name, options.query))
    .map(summarizeSubject);
  return paginate(
    sortRows(
      matches,
      (s) => s.name,
      options.sort === "sets" ? (s) => s.setCount : null,
      options.direction,
    ),
    page,
  );
}

// GET /api/admin/subjects?slug=… : the subject a URL names.
export async function findSubjectBySlug(
  slug: string,
): Promise<SubjectSummary | undefined> {
  const subject = subjects.find((s) => s.slug === slug);
  return subject && summarizeSubject(subject);
}

// ---- Who created what -------------------------------------------------

export interface CreatedCounts {
  subjects: number;
  sets: number;
  cards: number;
}

// How many subjects, sets and cards each admin (by id) has added since
// the app loaded. Kept apart from the content, so deleting something
// doesn't lower the count. The backend will store who created each row
// instead, and take the admin from the session rather than an argument.
const created = new Map<string, CreatedCounts>();

// For authApi's admin list and profiles: what `userId` has added.
export function createdBy(userId: string): CreatedCounts {
  return { subjects: 0, sets: 0, cards: 0, ...created.get(userId) };
}

export function cardsCreatedBy(userId: string): number {
  return createdBy(userId).cards;
}

function countCreated(userId: string | undefined, kind: keyof CreatedCounts) {
  if (!userId) return;
  const counts = createdBy(userId);
  counts[kind] += 1;
  created.set(userId, counts);
}

// POST /api/admin/subjects. A draft with no sets; names are unique,
// ignoring case. The slug is made from the name. `createdByUser`: the
// admin adding it.
export async function createSubject(
  input: SubjectInput,
  createdByUser?: string,
): Promise<SubjectSummary> {
  await delay();
  const name = input.name.trim();
  checkSubjectName(name);

  const subject: AdminSubject = {
    id: newId("subject"),
    slug: slugFor(name, "subject", subjects),
    name,
    description: input.description.trim(),
    status: "draft",
    sets: [],
  };
  subjects.push(subject);
  countCreated(createdByUser, "subjects");
  return summarizeSubject(subject);
}

// PATCH /api/admin/subjects/:subjectId. Renaming gives the subject a new
// slug, so its URL changes (the old one stops working); its id stays.
// The returned summary has the new slug.
export async function updateSubject(
  subjectId: string,
  update: SubjectUpdate,
): Promise<SubjectSummary> {
  await delay();
  const subject = storedSubject(subjectId);
  const name = update.name.trim();
  checkSubjectName(name, subjectId);

  subject.slug = renamedSlug(
    subject,
    subject.name,
    name,
    "subject",
    subjects.filter((s) => s.id !== subjectId),
  );
  subject.name = name;
  subject.description = update.description.trim();
  subject.status = update.status;
  return summarizeSubject(subject);
}

// DELETE /api/admin/subjects/:subjectId. Deletes its sets and their
// cards with it. There's no undo.
export async function deleteSubject(subjectId: string): Promise<void> {
  await delay();
  storedSubject(subjectId);
  subjects = subjects.filter((s) => s.id !== subjectId);
}

// ---- Sets -------------------------------------------------------------

// GET /api/admin/subjects/:subjectId/sets?page=N&query=…&sort=…&direction=…
// `query` narrows the list to sets whose title contains it; `sort`
// orders it by title or by number of cards.
export async function listSets(
  subjectId: string,
  page: number,
  options: SetListOptions = DEFAULT_SET_OPTIONS,
): Promise<Page<SetSummary>> {
  const matches = storedSubject(subjectId)
    .sets.filter((set) => matchesQuery(set.title, options.query))
    .map((set) => summarizeSet(subjectId, set));
  return paginate(
    sortRows(
      matches,
      (s) => s.title,
      options.sort === "cards" ? (s) => s.cardCount : null,
      options.direction,
    ),
    page,
  );
}

// GET /api/admin/subjects/:subjectId/sets?slug=… : the set a URL names,
// within its subject.
export async function findSetBySlug(
  subjectId: string,
  slug: string,
): Promise<SetSummary | undefined> {
  return tryRead(() => {
    const set = storedSubject(subjectId).sets.find((s) => s.slug === slug);
    return set && summarizeSet(subjectId, set);
  });
}

// POST /api/admin/subjects/:subjectId/sets. A draft with no cards. Titles
// are unique within their subject, ignoring case, and so are slugs.
// `createdByUser`: the admin adding it.
export async function createSet(
  subjectId: string,
  input: SetInput,
  createdByUser?: string,
): Promise<SetSummary> {
  await delay();
  const subject = storedSubject(subjectId);
  const title = input.title.trim();
  checkSetTitle(subject, title);

  const set: AdminSet = {
    id: newId("set"),
    slug: slugFor(title, "set", subject.sets),
    title,
    description: input.description.trim(),
    status: "draft",
    cards: [],
  };
  subject.sets.push(set);
  countCreated(createdByUser, "sets");
  return summarizeSet(subjectId, set);
}

// PATCH /api/admin/subjects/:subjectId/sets/:setId. Like subjects, a new
// title gives the set a new slug (and URL); its id stays.
export async function updateSet(
  subjectId: string,
  setId: string,
  update: SetUpdate,
): Promise<SetSummary> {
  await delay();
  const subject = storedSubject(subjectId);
  const set = storedSet(subjectId, setId);
  const title = update.title.trim();
  checkSetTitle(subject, title, setId);

  set.slug = renamedSlug(
    set,
    set.title,
    title,
    "set",
    subject.sets.filter((s) => s.id !== setId),
  );
  set.title = title;
  set.description = update.description.trim();
  set.status = update.status;
  return summarizeSet(subjectId, set);
}

// DELETE /api/admin/subjects/:subjectId/sets/:setId, with its cards.
export async function deleteSet(
  subjectId: string,
  setId: string,
): Promise<void> {
  await delay();
  const subject = storedSubject(subjectId);
  storedSet(subjectId, setId);
  subject.sets = subject.sets.filter((s) => s.id !== setId);
}

// ---- Cards ------------------------------------------------------------

// GET /api/admin/subjects/:subjectId/sets/:setId/cards?page=N, in set
// order.
export async function listCards(
  subjectId: string,
  setId: string,
  page: number,
): Promise<Page<Flashcard>> {
  const set = storedSet(subjectId, setId);
  return paginate(
    set.cards.map((card) => ({ ...card })),
    page,
  );
}

// GET /api/admin/subjects/:subjectId/sets/:setId/cards/:cardId
export async function getCard(
  subjectId: string,
  setId: string,
  cardId: string,
): Promise<Flashcard | undefined> {
  return tryRead(() => ({ ...storedCard(subjectId, setId, cardId) }));
}

// POST /api/admin/subjects/:subjectId/sets/:setId/cards. Added at the end
// of the set. A full set (MAX_CARDS_PER_SET) refuses more. `createdByUser` is
// the admin adding it.
export async function createCard(
  subjectId: string,
  setId: string,
  input: CardInput,
  createdByUser?: string,
): Promise<Flashcard> {
  await delay();
  const set = storedSet(subjectId, setId);
  if (set.cards.length >= MAX_CARDS_PER_SET) {
    throw new ContentError(
      `This set is full. A set holds at most ${MAX_CARDS_PER_SET} cards.`,
    );
  }

  const card: Flashcard = {
    id: newId("card"),
    question: input.question.trim(),
    answer: input.answer.trim(),
  };
  set.cards.push(card);
  countCreated(createdByUser, "cards");
  return { ...card };
}

// PATCH /api/admin/subjects/:subjectId/sets/:setId/cards/:cardId
export async function updateCard(
  subjectId: string,
  setId: string,
  cardId: string,
  input: CardInput,
): Promise<Flashcard> {
  await delay();
  const card = storedCard(subjectId, setId, cardId);
  card.question = input.question.trim();
  card.answer = input.answer.trim();
  return { ...card };
}

// DELETE /api/admin/subjects/:subjectId/sets/:setId/cards/:cardId
export async function deleteCard(
  subjectId: string,
  setId: string,
  cardId: string,
): Promise<void> {
  await delay();
  const set = storedSet(subjectId, setId);
  storedCard(subjectId, setId, cardId);
  set.cards = set.cards.filter((c) => c.id !== cardId);
}

// Tests only: go back to the seeded content, so each test starts the same.
export function resetMockContent() {
  subjects = seed();
  nextId = 1;
  created.clear();
}
