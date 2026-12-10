import { useRef, useState, type MouseEvent } from "react";
import type { Page } from "../../content/types";

// One list's pages: starts on the page the loader sent (`initial`) and
// fetches others through `fetchPage`, like Test History. The page number
// stays out of the URL.
//
// - `onPage` is Pagination's click handler (the page is in data-page).
// - `reload` fetches the page shown again, after a row on it was deleted.
//   The API clamps the page, so deleting the last row of the last page
//   lands on the page before it.
// - `goTo` fetches a page by number, e.g. the one an edited card was on.
// - `update` changes the list's options (search and sort, for subjects
//   and sets) and fetches page 1 with them. They're kept, so page buttons
//   and `reload` stay within the same search and order. Lists without
//   options (cards, Users) just ignore `fetchPage`'s second argument.
//
// Give the list a `key` that changes with its parent (the subject or set
// id): `initial` (page 1 with `initialOptions`) is only read on mount.
export function usePagedList<T, O extends object = Record<string, never>>(
  initial: Page<T>,
  fetchPage: (page: number, options: O) => Promise<Page<T>>,
  initialOptions: O = {} as O,
) {
  const [shown, setShown] = useState(initial);
  // What the toolbar last asked for: the sort menu shows this at once.
  const [options, setOptions] = useState(initialOptions);
  // What the shown page answers: "No subjects match …" names this search,
  // not one that's still loading.
  const [shownOptions, setShownOptions] = useState(initialOptions);
  // The latest options, read by goTo even before the re-render.
  const optionsRef = useRef(initialOptions);
  const [loading, setLoading] = useState(false);
  // Counts requests, so a slow answer to an earlier click, search or sort
  // can't replace the page from a later one.
  const latestRequest = useRef(0);

  async function load(page: number, nextOptions: O) {
    const request = ++latestRequest.current;
    setLoading(true);
    try {
      const next = await fetchPage(page, nextOptions);
      if (request === latestRequest.current) {
        setShown(next);
        setShownOptions(nextOptions);
      }
    } finally {
      if (request === latestRequest.current) setLoading(false);
    }
  }

  function goTo(page: number) {
    return load(page, optionsRef.current);
  }

  function update(change: Partial<O>) {
    const next = { ...optionsRef.current, ...change };
    optionsRef.current = next;
    setOptions(next);
    return load(1, next);
  }

  function onPage(e: MouseEvent<HTMLButtonElement>) {
    if (e.currentTarget.getAttribute("aria-disabled") === "true") return;
    void goTo(Number(e.currentTarget.dataset.page));
  }

  return {
    ...shown,
    options,
    shownOptions,
    loading,
    onPage,
    goTo,
    update,
    reload: () => goTo(shown.page),
  };
}
