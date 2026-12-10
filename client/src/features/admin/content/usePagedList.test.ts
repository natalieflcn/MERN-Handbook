import { describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { MouseEvent } from "react";
import type { Page } from "../../content/types";
import { usePagedList } from "./usePagedList";

type Fetch = (page: number) => Promise<Page<string>>;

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
function pageClick(page: number, disabled = false) {
  const button = document.createElement("button");
  button.dataset.page = String(page);
  button.setAttribute("aria-disabled", String(disabled));
  return { currentTarget: button } as unknown as MouseEvent<HTMLButtonElement>;
}

const initial = pageOf(["a", "b"], 1, 3);

function renderList(fetchPage: Fetch, start = initial) {
  return renderHook(() => usePagedList(start, fetchPage));
}

describe("usePagedList", () => {
  it("starts on the initial page, fetching nothing", () => {
    const fetchPage = vi.fn<Fetch>();
    const { result } = renderList(fetchPage);
    expect(result.current.items).toEqual(["a", "b"]);
    expect(result.current.page).toBe(1);
    expect(result.current.loading).toBe(false);
    expect(fetchPage).not.toHaveBeenCalled();
  });

  it("fetches the page a Pagination button names and shows it", async () => {
    const fetchPage = vi.fn<Fetch>(async (page) => pageOf(["p"], page, 3));
    const { result } = renderList(fetchPage);
    act(() => result.current.onPage(pageClick(2)));
    await waitFor(() => expect(result.current.page).toBe(2));
    expect(fetchPage).toHaveBeenCalledWith(2);
    expect(result.current.items).toEqual(["p"]);
    expect(result.current.loading).toBe(false);
  });

  it("ignores a click on a disabled button", () => {
    const fetchPage = vi.fn<Fetch>();
    const { result } = renderList(fetchPage);
    act(() => result.current.onPage(pageClick(0, true)));
    expect(fetchPage).not.toHaveBeenCalled();
  });

  it("is loading until the page arrives, keeping the old rows meanwhile", async () => {
    const answer = deferred<Page<string>>();
    const { result } = renderList(vi.fn<Fetch>(() => answer.promise));
    let going: Promise<void> = Promise.resolve();
    act(() => {
      going = result.current.goTo(2);
    });
    expect(result.current.loading).toBe(true);
    expect(result.current.items).toEqual(["a", "b"]);
    await act(async () => {
      answer.resolve(pageOf(["next"], 2, 3));
      await going;
    });
    expect(result.current.loading).toBe(false);
    expect(result.current.items).toEqual(["next"]);
  });

  it("reload fetches the page shown again", async () => {
    const fetchPage = vi.fn<Fetch>(async (page) => pageOf(["r"], page, 3));
    const { result } = renderList(fetchPage, pageOf(["a"], 2, 3));
    await act(() => result.current.reload());
    expect(fetchPage).toHaveBeenCalledWith(2);
    expect(result.current.items).toEqual(["r"]);
  });

  it("takes the page the API clamps to when a reload comes back shorter", async () => {
    const fetchPage = vi.fn<Fetch>(async () => pageOf(["only"], 1, 1));
    const { result } = renderList(fetchPage, pageOf(["x"], 2, 2));
    await act(() => result.current.reload());
    expect(result.current.page).toBe(1);
  });

  it("ignores a slow earlier request that answers after a later one", async () => {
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
      first = result.current.goTo(2);
    });
    act(() => {
      second = result.current.goTo(3);
    });
    await act(async () => {
      fast.resolve(pageOf(["three"], 3, 3));
      await second;
    });
    await act(async () => {
      slow.resolve(pageOf(["two"], 2, 3));
      await first;
    });
    expect(result.current.items).toEqual(["three"]);
    expect(result.current.page).toBe(3);
    expect(result.current.loading).toBe(false);
  });

  it("uses the latest fetchPage, so a list can fetch with its current options", async () => {
    const first = vi.fn<Fetch>(async (page) => pageOf([`a${page}`], page, 3));
    const second = vi.fn<Fetch>(async (page) => pageOf([`b${page}`], page, 3));
    const { result, rerender } = renderHook(
      ({ fetchPage }) => usePagedList(initial, fetchPage),
      { initialProps: { fetchPage: first } },
    );
    rerender({ fetchPage: second });
    await act(() => result.current.goTo(2));
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledWith(2);
    expect(result.current.items).toEqual(["b2"]);
  });

  it("doesn't read a changed initial page after mount (the page is keyed instead)", () => {
    const { result, rerender } = renderHook(
      ({ start }) => usePagedList(start, vi.fn<Fetch>()),
      { initialProps: { start: pageOf(["first"]) } },
    );
    rerender({ start: pageOf(["second"]) });
    expect(result.current.items).toEqual(["first"]);
  });

  it("no longer offers options, update or shownOptions", () => {
    const { result } = renderList(vi.fn<Fetch>());
    expect(result.current).not.toHaveProperty("options");
    expect(result.current).not.toHaveProperty("update");
    expect(result.current).not.toHaveProperty("shownOptions");
  });
});
