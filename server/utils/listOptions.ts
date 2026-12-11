import type { Request } from "express";

export interface ListOptions<CountSort extends string> {
  query: string;
  sort: "name" | CountSort;
  direction: "asc" | "desc";
}

// Reads ?query=&sort=&direction= from a list's URL. Besides the name, each
// list sorts by one count (`countSort`), such as "sets" for subjects.
// Anything unexpected falls back to the default: everything, Name A–Z.
export function readListOptions<CountSort extends string>(
  { query, sort, direction }: Request["query"],
  countSort: CountSort,
): ListOptions<CountSort> {
  return {
    query: typeof query === "string" ? query.trim() : "",
    sort: sort === countSort ? countSort : "name",
    direction: direction === "desc" ? "desc" : "asc",
  };
}
