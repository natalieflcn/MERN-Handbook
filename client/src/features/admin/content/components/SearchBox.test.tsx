import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import SearchBox, { SEARCH_DELAY_MS } from "./SearchBox";

// Typing goes through fireEvent: userEvent waits on setTimeouts of its own,
// which a stopped fake clock never runs.

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

const box = () => screen.getByRole("searchbox", { name: "Search subjects" });
const typeText = (value: string) =>
  fireEvent.change(box(), { target: { value } });
const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));

function renderBox() {
  const onSearch = vi.fn();
  render(<SearchBox label="Search subjects" onSearch={onSearch} />);
  return onSearch;
}

describe("SearchBox", () => {
  it("waits 300 ms", () => {
    expect(SEARCH_DELAY_MS).toBe(300);
  });

  it("is a search box labelled and placeheld by its label, starting empty", () => {
    renderBox();
    expect(box()).toHaveAttribute("type", "search");
    expect(box()).toHaveAttribute("placeholder", "Search subjects");
    expect(box()).toHaveValue("");
    expect(screen.getByText("Search subjects")).toHaveClass("sr-only");
  });

  it("searches nothing on mount", () => {
    const onSearch = renderBox();
    advance(SEARCH_DELAY_MS * 3);
    expect(onSearch).not.toHaveBeenCalled();
  });

  it("searches 300 ms after typing stops, not before", () => {
    const onSearch = renderBox();
    typeText("react");
    advance(SEARCH_DELAY_MS - 1);
    expect(onSearch).not.toHaveBeenCalled();
    advance(1);
    expect(onSearch).toHaveBeenCalledTimes(1);
    expect(onSearch).toHaveBeenCalledWith("react");
  });

  it("restarts the wait with each keystroke and searches once for the whole text", () => {
    const onSearch = renderBox();
    typeText("r");
    advance(200);
    typeText("re");
    advance(200);
    typeText("rea");
    advance(SEARCH_DELAY_MS - 1);
    expect(onSearch).not.toHaveBeenCalled();
    advance(1);
    expect(onSearch).toHaveBeenCalledTimes(1);
    expect(onSearch).toHaveBeenCalledWith("rea");
  });

  it("sends the text trimmed but keeps the spaces in the box", () => {
    const onSearch = renderBox();
    typeText("  sql ");
    advance(SEARCH_DELAY_MS);
    expect(onSearch).toHaveBeenCalledWith("sql");
    expect(box()).toHaveValue("  sql ");
  });

  it("doesn't search again when only spaces around the text change", () => {
    const onSearch = renderBox();
    typeText("react");
    advance(SEARCH_DELAY_MS);
    typeText("react ");
    advance(SEARCH_DELAY_MS);
    typeText(" react  ");
    advance(SEARCH_DELAY_MS);
    expect(onSearch).toHaveBeenCalledTimes(1);
  });

  it("doesn't search when the text returns to the last search before the wait ends", () => {
    const onSearch = renderBox();
    typeText("react");
    advance(SEARCH_DELAY_MS);
    typeText("reac");
    advance(100);
    typeText("react");
    advance(SEARCH_DELAY_MS);
    expect(onSearch).toHaveBeenCalledTimes(1);
  });

  it("sends an empty search when the box is cleared after a search", () => {
    const onSearch = renderBox();
    typeText("react");
    advance(SEARCH_DELAY_MS);
    typeText("");
    advance(SEARCH_DELAY_MS);
    expect(onSearch).toHaveBeenLastCalledWith("");
    expect(onSearch).toHaveBeenCalledTimes(2);
  });

  it("sends nothing for only spaces typed into an empty box", () => {
    const onSearch = renderBox();
    typeText("   ");
    advance(SEARCH_DELAY_MS);
    expect(onSearch).not.toHaveBeenCalled();
  });

  it("calls the latest onSearch without restarting the wait when the parent re-renders", () => {
    const calls: string[] = [];
    let rerender: () => void = () => {};
    function Parent() {
      const [n, setN] = useState(0);
      rerender = () => setN((x) => x + 1);
      return (
        <SearchBox
          label="Search subjects"
          onSearch={(q) => calls.push(`${n}:${q}`)}
        />
      );
    }
    render(<Parent />);
    typeText("go");
    advance(200);
    act(() => rerender());
    advance(100);
    expect(calls).toEqual(["1:go"]);
  });
});
