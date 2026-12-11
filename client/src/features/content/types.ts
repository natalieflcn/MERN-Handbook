import type { MockSet, MockSubject } from "../study/data/mockStudyData";
import type { Flashcard } from "../study/types";

// The most cards a set may hold, which keeps a Leitner session a
// manageable length.
export const MAX_CARDS_PER_SET = 30;

// Rows per page in every admin content list (subjects, sets, cards).
export const CONTENT_PAGE_SIZE = 10;

// Content as admins see it: the Study shapes plus a status. Students and
// guests will only ever be sent published content (see contentApi.ts).
//
// - draft: being written, hidden from everyone but admins (new content
//   starts here).
// - published: visible in Study and Test.
// Unpublishing goes back to draft. There's no archived status (user's
// decision, 2026-12-08): content is either draft, published or deleted.
export type ContentStatus = "draft" | "published";

// How content is stored (one tree, like the Study mock data).
//
// Subjects and sets have two identifiers:
// - `id`: fixed for good. Other data (test history) points at it. The
//   backend will generate it; the mock uses the seed ids, or "subject-5"
//   style counters for new content.
// - `slug`: the URL segment ("javascript"), made from the name. It changes
//   when the name does, so the URL follows renames.
export interface AdminSet extends MockSet {
  slug: string;
  status: ContentStatus;
}

export interface AdminSubject extends Omit<MockSubject, "sets"> {
  slug: string;
  status: ContentStatus;
  sets: AdminSet[];
}

// What the API sends: one level at a time, with counts instead of the
// level below, which comes a page at a time.
export interface SubjectSummary {
  id: string;
  slug: string;
  name: string;
  description: string;
  status: ContentStatus;
  setCount: number;
  cardCount: number;
}

export interface SetSummary {
  id: string;
  slug: string;
  subjectId: string;
  name: string;
  description: string;
  status: ContentStatus;
  cardCount: number;
}

// One page of a list. `page` is 1-based and always a real page: asking
// past the end (say, after deleting the last row of the last page) gives
// the last page instead.
export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageCount: number;
  pageSize: number;
}

// How a list of subjects or sets is searched and sorted. `query` matches
// anywhere in the name, ignoring case; "" matches all.
// Ties on a count are always broken by name A–Z.
export type SortDirection = "asc" | "desc";
export type SubjectSort = "name" | "sets";
export type SetSort = "name" | "cards";

export interface ListOptions<Sort extends string> {
  query: string;
  sort: Sort;
  direction: SortDirection;
}

export type SubjectListOptions = ListOptions<SubjectSort>;
export type SetListOptions = ListOptions<SetSort>;

// Both lists start alphabetical, unsearched.
export const DEFAULT_SUBJECT_OPTIONS: SubjectListOptions = {
  query: "",
  sort: "name",
  direction: "asc",
};
export const DEFAULT_SET_OPTIONS: SetListOptions = {
  query: "",
  sort: "name",
  direction: "asc",
};

// What the forms send. Create forms leave out the status: new content
// always starts as a draft.
export interface SubjectInput {
  name: string;
  description: string;
}

export interface SetInput {
  name: string;
  description: string;
}

export interface CardInput {
  question: string;
  answer: string;
}

export type SubjectUpdate = SubjectInput & { status: ContentStatus };
export type SetUpdate = SetInput & { status: ContentStatus };

export type { Flashcard };
