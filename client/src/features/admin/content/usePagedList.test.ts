import { describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { MouseEvent } from "react";
import type { Page } from "../../content/types";
import { usePagedList } from "./usePagedList";

// Options shaped like the subject and set lists' (search and sort).
interface Options {
  query: string;
  sort: "name" | "count";
  direction: "asc" | "desc";
}
const DEFAULTS: Options = { query: "", sort: "name", direction: "asc" };

type Fetch = (page: number, options: Options) => Promise<Page<string>>;

// A page of `items` as page `page` of `pageCount`.
function pageOf(items: string[], page = 1, pageCount = 1): Page<string> {
  return { items, total: items.length, page, pageCount, pageSize: 10 };
}

// A request the test answers by hand, to control the order responses land.
function deferred<T>() {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>((r) => (resolve = r));
  return { promise, resolve };
}

// A click on a Pagination button for `page`.
function pageClick(page: number) {
  const button = document.createElement("button");
  button.dataset.page = String(page);
  button.setAttribute("aria-disabled", "false");
  return { currentTarget: button } as unknown as MouseEvent<HTMLButtonElement>;
}

const initial = pageOf(["a", "b"]);

function renderList(fetchPage: Fetch, start = initial) {
  return renderHook(() => usePagedList(start, fetchPage, DEFAULTS));
}

describe("usePagedList options", () => {
  it("starts on the initial page with the initial options, fetching nothing", () => {
    const fetchPage = vi.fn<Fetch>();
    const { result } = renderList(fetchPage);
    expect(result.current.items).toEqual(["a", "b"]);
    expect(result.current.options).toEqual(DEFAULTS);
    expect(result.current.shownOptions).toEqual(DEFAULTS);
    expect(fetchPage).not.toHaveBeenCalled();
  });

  it("merges an update into the options and fetches page 1 with them", async () => {
    const fetchPage = vi.fn<Fetch>(async () => pageOf(["match"]));
    const { result } = renderList(fetchPage, pageOf(["a"], 2, 3));
    await act(() => result.current.update({ query: "react" }));
    expect(fetchPage).toHaveBeenCalledWith(1, { ...DEFAULTS, query: "react" });
    expect(result.current.items).toEqual(["match"]);
    expect(result.current.page).toBe(1);

    await act(() =>
      result.current.update({ sort: "count", direction: "desc" }),
    );
    expect(fetchPage).toHaveBeenLastCalledWith(1, {
      query: "react",
      sort: "count",
      direction: "desc",
    });
    expect(result.current.shownOptions).toEqual({
      query: "react",
      sort: "count",
      direction: "desc",
    });
  });

  it("shows the requested options at once, but the shown ones only when the page arrives", async () => {
    const answer = deferred<Page<string>>();
    const fetchPage = vi.fn<Fetch>(() => answer.promise);
    const { result } = renderList(fetchPage);
    let updating: Promise<void> = Promise.resolve();
    act(() => {
      updating = result.current.update({ query: "x" });
    });
    expect(result.current.options.query).toBe("x");
    expect(result.current.shownOptions.query).toBe("");
    expect(result.current.loading).toBe(true);
    expect(result.current.items).toEqual(["a", "b"]);

    await act(async () => {
      answer.resolve(pageOf([]));
      await updating;
    });
    expect(result.current.shownOptions.query).toBe("x");
    expect(result.current.loading).toBe(false);
  });

  it("keeps the options for page buttons, goTo and reload", async () => {
    const fetchPage = vi.fn<Fetch>(async (page) => pageOf(["r"], page, 3));
    const { result } = renderList(fetchPage);
    await act(() => result.current.update({ query: "react", sort: "count" }));
    const kept = { ...DEFAULTS, query: "react", sort: "count" };

    act(() => result.current.onPage(pageClick(2)));
    await waitFor(() => expect(result.current.page).toBe(2));
    expect(fetchPage).toHaveBeenLastCalledWith(2, kept);

    await act(() => result.current.goTo(3));
    expect(fetchPage).toHaveBeenLastCalledWith(3, kept);

    await act(() => result.current.reload());
    expect(fetchPage).toHaveBeenLastCalledWith(3, kept);
  });

  it("pages with the latest options even before their search has answered", async () => {
    const slow = deferred<Page<string>>();
    const fetchPage = vi
      .fn<Fetch>()
      .mockReturnValueOnce(slow.promise)
      .mockResolvedValue(pageOf(["p2"], 2, 2));
    const { result } = renderList(fetchPage);
    act(() => {
      void result.current.update({ query: "new" });
    });
    await act(() => result.current.goTo(2));
    expect(fetchPage).toHaveBeenLastCalledWith(2, {
      ...DEFAULTS,
      query: "new",
    });
  });

  it("goes back to the full list when the search is cleared", async () => {
    const fetchPage = vi.fn<Fetch>(async (_page, options) =>
      pageOf(options.query ? ["r"] : ["a", "b", "c"]),
    );
    const { result } = renderList(fetchPage);
    await act(() => result.current.update({ query: "r" }));
    await act(() => result.current.update({ query: "" }));
    expect(fetchPage).toHaveBeenLastCalledWith(1, DEFAULTS);
    expect(result.current.shownOptions.query).toBe("");
    expect(result.current.items).toEqual(["a", "b", "c"]);
  });

  it("ignores a slow earlier search that answers after a later one", async () => {
    const slow = deferred<Page<string>>();
    const fast = deferred<Page<string>>();
    const fetchPage = vi
      .fn<Fetch>()
      .mockReturnValueOnce(slow.promise)
      .mockReturnValueOnce(fast.promise);
    const { result } = renderList(fetchPage);

    let first: Promise<void> = Promise.resolve();
    let second: Promise<void> = Promise.resolve();
    act(() => {
      first = result.current.update({ query: "re" });
    });
    act(() => {
      second = result.current.update({ query: "react" });
    });
    await act(async () => {
      fast.resolve(pageOf(["React.js"]));
      await second;
    });
    await act(async () => {
      slow.resolve(pageOf(["React.js", "Rest"]));
      await first;
    });
    expect(result.current.items).toEqual(["React.js"]);
    expect(result.current.shownOptions.query).toBe("react");
    expect(result.current.loading).toBe(false);
  });

  it("ignores a slow page request that answers after a search", async () => {
    const slowPage = deferred<Page<string>>();
    const fetchPage = vi
      .fn<Fetch>()
      .mockReturnValueOnce(slowPage.promise)
      .mockResolvedValueOnce(pageOf(["hit"]));
    const { result } = renderList(fetchPage, pageOf(["a"], 1, 2));

    let paging: Promise<void> = Promise.resolve();
    act(() => {
      paging = result.current.goTo(2);
    });
    await act(() => result.current.update({ query: "hit" }));
    await act(async () => {
      slowPage.resolve(pageOf(["page two"], 2, 2));
      await paging;
    });
    expect(result.current.items).toEqual(["hit"]);
    expect(result.current.shownOptions.query).toBe("hit");
    expect(result.current.page).toBe(1);
  });

  it("still works for lists that fetch by page only", async () => {
    const fetchPage = vi.fn(async (page: number) => pageOf(["p"], page, 2));
    const { result } = renderHook(() => usePagedList(initial, fetchPage));
    await act(() => result.current.goTo(2));
    expect(fetchPage).toHaveBeenCalledWith(2, {});
    expect(result.current.page).toBe(2);
  });
});
