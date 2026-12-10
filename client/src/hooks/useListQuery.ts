import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router";
import type { SortOption } from "../components/ui/sortOptions";
import type { ListOptions } from "../features/content/types";

// A list's search and sort, kept in the URL (?q=react&sort=sets&dir=asc)
// so Back from an item returns to the same list. Anything at its default
// is left out of the URL, so a plain URL shows the menu's first option
// with no search. Each change replaces the history entry instead of adding
// one, like the Users page, so Back leaves the list.

// Reads the URL. A missing `sort` means the first option's field, so a
// lone ?dir=desc is "Name Z–A". A missing `dir` means the direction the
// field has first in the menu (?sort=sets is "Most sets"). A sort the menu
// doesn't have shows the first option, so a hand-edited URL still shows a
// list.
export function parseListQuery<Sort extends string>(
  params: URLSearchParams,
  options: SortOption<Sort>[],
): ListOptions<Sort> {
  const query = (params.get("q") ?? "").trim();
  const sort = params.get("sort") ?? options[0].sort;
  const dir = params.get("dir");
  const forSort = options.filter((o) => o.sort === sort);
  const picked =
    forSort.find((o) => o.direction === dir) ?? forSort[0] ?? options[0];
  return { query, sort: picked.sort, direction: picked.direction };
}

// The URL for a search and sort, leaving out whatever is at its default.
export function toListSearchParams<Sort extends string>(
  list: ListOptions<Sort>,
  options: SortOption<Sort>[],
): URLSearchParams {
  const params = new URLSearchParams();
  const query = list.query.trim();
  if (query) params.set("q", query);
  if (list.sort !== options[0].sort) params.set("sort", list.sort);
  const firstForSort = options.find((o) => o.sort === list.sort);
  if (firstForSort && list.direction !== firstForSort.direction) {
    params.set("dir", list.direction);
  }
  return params;
}

// The list's search and sort from the URL, and a function that changes
// part of it: update({ query: "react" }) keeps the sort.
export function useListQuery<Sort extends string>(
  options: SortOption<Sort>[],
): [ListOptions<Sort>, (change: Partial<ListOptions<Sort>>) => void] {
  const [searchParams, setSearchParams] = useSearchParams();
  const list = useMemo(
    () => parseListQuery(searchParams, options),
    [searchParams, options],
  );

  const update = useCallback(
    (change: Partial<ListOptions<Sort>>) =>
      setSearchParams(toListSearchParams({ ...list, ...change }, options), {
        replace: true,
      }),
    [list, options, setSearchParams],
  );

  return [list, update];
}
