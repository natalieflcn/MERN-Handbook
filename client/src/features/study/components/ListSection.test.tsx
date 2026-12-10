import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { SEARCH_DELAY_MS } from "../../../components/ui/SearchBox";
import type { ListOptions } from "../../content/types";
import { SET_LIST_SORTS, type SetListSort } from "../listQuery";
import ListSection from "./ListSection";

// The shared frame around the student subject and set lists: heading,
// count, toolbar, and the empty text when nothing matches.

afterEach(() => {
  vi.useRealTimers();
});

const A_Z: ListOptions<SetListSort> = {
  query: "",
  sort: "name",
  direction: "asc",
};

function renderSection({
  count,
  list = A_Z,
  showCount,
}: {
  count: number;
  list?: ListOptions<SetListSort>;
  showCount?: boolean;
}) {
  const onChange = vi.fn();
  render(
    <ListSection
      title="Sets"
      showCount={showCount}
      noun="set"
      searchLabel="Search sets"
      sortOptions={SET_LIST_SORTS}
      list={list}
      onChange={onChange}
      count={count}
    >
      <ul>
        <li>The items</li>
      </ul>
    </ListSection>,
    { wrapper: MemoryRouter }, // the toolbar reads the URL
  );
  return onChange;
}

const section = () => screen.getByRole("region", { name: "Sets" });

describe("ListSection", () => {
  it("is a region named by its h2, with the count under it shown by default", () => {
    renderSection({ count: 3 });
    expect(
      within(section()).getByRole("heading", { level: 2, name: "Sets" }),
    ).toBeInTheDocument();
    const count = within(section()).getByText("3 sets");
    expect(count).toHaveAttribute("aria-live", "polite");
    expect(count).not.toHaveClass("sr-only");
  });

  it("says '1 set' for one", () => {
    renderSection({ count: 1 });
    expect(within(section()).getByText("1 set")).toBeInTheDocument();
  });

  it("keeps the count for screen readers only when showCount is false", () => {
    renderSection({ count: 3, showCount: false });
    const count = within(section()).getByText("3 sets");
    expect(count).toHaveClass("sr-only");
    expect(count).toHaveAttribute("aria-live", "polite");
    expect(
      within(section()).getByRole("heading", { level: 2, name: "Sets" }),
    ).toBeVisible();
  });

  it("shows the items when there are some", () => {
    renderSection({ count: 1 });
    expect(within(section()).getByText("The items")).toBeInTheDocument();
    expect(screen.queryByText(/There are no sets/)).not.toBeInTheDocument();
  });

  it("says there are none yet, without the items, when nothing exists and there's no search", () => {
    renderSection({ count: 0 });
    expect(
      within(section()).getByText("There are no sets yet."),
    ).toBeInTheDocument();
    expect(screen.queryByText("The items")).not.toBeInTheDocument();
    expect(within(section()).getByText("0 sets")).toBeInTheDocument();
  });

  it("names the search when nothing matches it", () => {
    renderSection({ count: 0, list: { ...A_Z, query: "hooks" } });
    expect(
      within(section()).getByText("No sets match “hooks”."),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("There are no sets yet."),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("The items")).not.toBeInTheDocument();
  });

  it("shows the list's search in the box and its sort in the menu", () => {
    renderSection({
      count: 1,
      list: { query: "clos", sort: "questions", direction: "asc" },
    });
    expect(screen.getByRole("searchbox", { name: "Search sets" })).toHaveValue(
      "clos",
    );
    const menu = screen.getByRole("combobox", {
      name: "Sort by",
    }) as HTMLSelectElement;
    expect(menu.selectedOptions[0].textContent).toBe("Sort: Fewest questions");
  });

  it("sends a search as a query-only change once typing pauses", () => {
    vi.useFakeTimers();
    const onChange = renderSection({ count: 3 });
    fireEvent.change(screen.getByRole("searchbox", { name: "Search sets" }), {
      target: { value: " clos " },
    });
    act(() => vi.advanceTimersByTime(SEARCH_DELAY_MS));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith({ query: "clos" });
  });

  it("sends a picked sort as the field and direction together", () => {
    const onChange = renderSection({ count: 3 });
    fireEvent.change(screen.getByRole("combobox", { name: "Sort by" }), {
      target: { value: "questions:desc" },
    });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith({
      sort: "questions",
      direction: "desc",
    });
  });
});
