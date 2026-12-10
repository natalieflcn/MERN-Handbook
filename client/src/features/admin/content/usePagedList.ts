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
//
// A list with a search or sort keeps them in the URL; `fetchPage` asks for
// the same ones, so other pages stay within them. Give the list a `key`
// that changes with its parent (the subject or set id) and with the URL's
// search: `initial` is only read on mount.
export function usePagedList<T>(
  initial: Page<T>,
  fetchPage: (page: number) => Promise<Page<T>>,
) {
  const [shown, setShown] = useState(initial);
  const [loading, setLoading] = useState(false);
  // Counts requests, so a slow answer to an earlier click can't replace
  // the page from a later one.
  const latestRequest = useRef(0);

  async function goTo(page: number) {
    const request = ++latestRequest.current;
    setLoading(true);
    try {
      const next = await fetchPage(page);
      if (request === latestRequest.current) setShown(next);
    } finally {
      if (request === latestRequest.current) setLoading(false);
    }
  }

  function onPage(e: MouseEvent<HTMLButtonElement>) {
    if (e.currentTarget.getAttribute("aria-disabled") === "true") return;
    void goTo(Number(e.currentTarget.dataset.page));
  }

  return {
    ...shown,
    loading,
    onPage,
    goTo,
    reload: () => goTo(shown.page),
  };
}
