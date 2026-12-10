import type { SortOption } from "../../components/ui/sortOptions";
import type { ListOptions, SortDirection } from "../content/types";
import type { FlashcardSet, Subject } from "./types";

// The search and Sort menus over the student subject and set lists (/study,
// /test and each subject's page). The same choices as the admin lists, with
// "questions" for a set's size, as the student pages call them. The first
// option is the default.

export type SubjectListSort = "name" | "sets";
export type SetListSort = "name" | "questions";

export const SUBJECT_LIST_SORTS: SortOption<SubjectListSort>[] = [
  { sort: "name", direction: "asc", label: "Name A–Z" },
  { sort: "name", direction: "desc", label: "Name Z–A" },
  { sort: "sets", direction: "desc", label: "Most sets" },
  { sort: "sets", direction: "asc", label: "Fewest sets" },
];

export const SET_LIST_SORTS: SortOption<SetListSort>[] = [
  { sort: "name", direction: "asc", label: "Name A–Z" },
  { sort: "name", direction: "desc", label: "Name Z–A" },
  { sort: "questions", direction: "desc", label: "Most questions" },
  { sort: "questions", direction: "asc", label: "Fewest questions" },
];

// The rows whose name contains the search, ignoring case, sorted by name
// or by a count with ties broken by name A–Z. Names ignore case, and
// numbers in them sort by value ("Week 2" before "Week 10"), like the admin
// lists (contentApi's sortRows).
function searchAndSort<T>(
  rows: T[],
  query: string,
  name: (row: T) => string,
  count: ((row: T) => number) | null,
  direction: SortDirection,
): T[] {
  const q = query.trim().toLowerCase();
  const sign = direction === "asc" ? 1 : -1;
  const byName = (a: T, b: T) =>
    name(a).localeCompare(name(b), undefined, {
      sensitivity: "base",
      numeric: true,
    });
  return rows
    .filter((row) => name(row).toLowerCase().includes(q))
    .sort((a, b) =>
      count
        ? sign * (count(a) - count(b)) || byName(a, b)
        : sign * byName(a, b),
    );
}

export function searchSubjects(
  subjects: Subject[],
  { query, sort, direction }: ListOptions<SubjectListSort>,
): Subject[] {
  return searchAndSort(
    subjects,
    query,
    (s) => s.name,
    sort === "sets" ? (s) => s.sets.length : null,
    direction,
  );
}

export function searchSets(
  sets: FlashcardSet[],
  { query, sort, direction }: ListOptions<SetListSort>,
): FlashcardSet[] {
  return searchAndSort(
    sets,
    query,
    (s) => s.title,
    sort === "questions" ? (s) => s.cards.length : null,
    direction,
  );
}
