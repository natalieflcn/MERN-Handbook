import type { SetSort, SortDirection, SubjectSort } from "../../content/types";

export interface SortOption<Sort extends string> {
  sort: Sort;
  direction: SortDirection;
  label: string;
}

// The Sort menus over the Subjects and Sets lists, in menu order. Each is
// a field and a direction together; the first is the default (it matches
// DEFAULT_SUBJECT_OPTIONS / DEFAULT_SET_OPTIONS).
export const SUBJECT_SORTS: SortOption<SubjectSort>[] = [
  { sort: "name", direction: "asc", label: "Name A–Z" },
  { sort: "name", direction: "desc", label: "Name Z–A" },
  { sort: "sets", direction: "desc", label: "Most sets" },
  { sort: "sets", direction: "asc", label: "Fewest sets" },
];

export const SET_SORTS: SortOption<SetSort>[] = [
  { sort: "title", direction: "asc", label: "Name A–Z" },
  { sort: "title", direction: "desc", label: "Name Z–A" },
  { sort: "cards", direction: "desc", label: "Most cards" },
  { sort: "cards", direction: "asc", label: "Fewest cards" },
];

// The menu value for an option: "sets:desc".
export function sortValue(sort: string, direction: SortDirection) {
  return `${sort}:${direction}`;
}
