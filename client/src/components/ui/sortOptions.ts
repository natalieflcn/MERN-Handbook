import type { SortDirection } from "../../features/content/types";

// One choice in a Sort menu: a field and a direction together, with the
// words the menu shows after "Sort: ".
export interface SortOption<Sort extends string> {
  sort: Sort;
  direction: SortDirection;
  label: string;
}

// The menu value for an option: "sets:desc".
export function sortValue(sort: string, direction: SortDirection) {
  return `${sort}:${direction}`;
}
