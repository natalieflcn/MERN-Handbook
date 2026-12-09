import type { AdminSort, SortDirection, StudentSort } from "../../auth/authApi";

// The Users page's search, sort and Students/Admins choice, kept in the
// URL (/admin/users?role=admins&q=maya&sort=name&dir=desc) so Back from a
// profile returns to the same list. Defaults are left out of the URL, so
// plain /admin/users is students, newest first. The page number never
// goes in the URL.

export type UsersRole = "students" | "admins";

export type UsersQuery =
  | {
      role: "students";
      query: string;
      sort: StudentSort;
      direction: SortDirection;
    }
  | {
      role: "admins";
      query: string;
      sort: AdminSort;
      direction: SortDirection;
    };

export type UsersSort = StudentSort | AdminSort;

export interface SortOption<Sort> {
  sort: Sort;
  direction: SortDirection;
  label: string;
}

// The Sort menu's options for each list, in menu order. Each is a field
// and a direction together; the first is the default.
export const SORT_OPTIONS: {
  students: SortOption<StudentSort>[];
  admins: SortOption<AdminSort>[];
} = {
  students: [
    { sort: "joined", direction: "desc", label: "Newest joined" },
    { sort: "joined", direction: "asc", label: "Oldest joined" },
    { sort: "name", direction: "asc", label: "Name A–Z" },
    { sort: "name", direction: "desc", label: "Name Z–A" },
    { sort: "score", direction: "desc", label: "Highest score" },
    { sort: "score", direction: "asc", label: "Lowest score" },
  ],
  admins: [
    { sort: "joined", direction: "desc", label: "Newest joined" },
    { sort: "joined", direction: "asc", label: "Oldest joined" },
    { sort: "name", direction: "asc", label: "Name A–Z" },
    { sort: "name", direction: "desc", label: "Name Z–A" },
    { sort: "cards", direction: "desc", label: "Most cards" },
    { sort: "cards", direction: "asc", label: "Fewest cards" },
  ],
};

// The direction a field has when the URL gives none: names A–Z,
// everything else biggest or newest first. Keeps that out of the URL.
export function defaultDirection(sort: UsersSort): SortDirection {
  return sort === "name" ? "asc" : "desc";
}

// The menu value for a field and direction: "name:asc".
export function sortValue(sort: UsersSort, direction: SortDirection) {
  return `${sort}:${direction}`;
}

// The option the URL names, or the list's default (newest joined) for
// anything missing or unknown, so a hand-edited URL still shows a list.
function findOption<Sort>(
  options: SortOption<Sort>[],
  params: URLSearchParams,
): SortOption<Sort> {
  const sort = params.get("sort") ?? "joined";
  const dir = params.get("dir");
  const direction =
    dir === "asc" || dir === "desc" ? dir : defaultDirection(sort as UsersSort);
  return (
    options.find((o) => o.sort === sort && o.direction === direction) ??
    options[0]
  );
}

// Reads the URL.
export function parseUsersQuery(params: URLSearchParams): UsersQuery {
  const query = params.get("q") ?? "";
  if (params.get("role") === "admins") {
    const { sort, direction } = findOption(SORT_OPTIONS.admins, params);
    return { role: "admins", query, sort, direction };
  }
  const { sort, direction } = findOption(SORT_OPTIONS.students, params);
  return { role: "students", query, sort, direction };
}

// The URL for `q`, leaving out whatever is at its default.
export function toSearchParams(q: UsersQuery): URLSearchParams {
  const params = new URLSearchParams();
  if (q.role === "admins") params.set("role", "admins");
  if (q.query.trim()) params.set("q", q.query.trim());
  if (q.sort !== "joined") params.set("sort", q.sort);
  if (q.direction !== defaultDirection(q.sort)) params.set("dir", q.direction);
  return params;
}
