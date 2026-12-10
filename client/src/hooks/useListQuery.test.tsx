import { describe, expect, it } from "vitest";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, useLocation, useNavigate } from "react-router";
import type { SortOption } from "../components/ui/sortOptions";
import {
  parseListQuery,
  toListSearchParams,
  useListQuery,
} from "./useListQuery";

type Sort = "name" | "sets";
// Like the subject lists: Most sets (desc) comes before Fewest sets.
const OPTIONS: SortOption<Sort>[] = [
  { sort: "name", direction: "asc", label: "Name A–Z" },
  { sort: "name", direction: "desc", label: "Name Z–A" },
  { sort: "sets", direction: "desc", label: "Most sets" },
  { sort: "sets", direction: "asc", label: "Fewest sets" },
];

const parse = (qs: string) => parseListQuery(new URLSearchParams(qs), OPTIONS);
const write = (query: string, sort: Sort, direction: "asc" | "desc") =>
  toListSearchParams({ query, sort, direction }, OPTIONS).toString();

describe("parseListQuery", () => {
  it("is the first option with no search for an empty URL", () => {
    expect(parse("")).toEqual({ query: "", sort: "name", direction: "asc" });
  });

  it("trims q", () => {
    expect(parse("q=%20react%20").query).toBe("react");
    expect(parse("q=%20%20").query).toBe("");
  });

  it("reads sort and dir together", () => {
    expect(parse("sort=sets&dir=asc")).toEqual({
      query: "",
      sort: "sets",
      direction: "asc",
    });
    expect(parse("sort=name&dir=desc").direction).toBe("desc");
  });

  it("takes the direction the sort has first when dir is missing", () => {
    expect(parse("sort=sets").direction).toBe("desc");
    expect(parse("sort=name").direction).toBe("asc");
  });

  it("treats an invalid dir like a missing one", () => {
    expect(parse("sort=sets&dir=sideways").direction).toBe("desc");
    expect(parse("sort=name&dir=").direction).toBe("asc");
  });

  it("uses the first option for an unknown sort", () => {
    expect(parse("sort=bogus&dir=desc")).toEqual({
      query: "",
      sort: "name",
      direction: "asc",
    });
  });

  it("reads a lone dir as the default sort in that direction", () => {
    // What toListSearchParams writes for Name Z–A.
    expect(parse("dir=desc")).toEqual({
      query: "",
      sort: "name",
      direction: "desc",
    });
  });
});

describe("toListSearchParams", () => {
  it("is empty for Name A–Z with no search", () => {
    expect(write("", "name", "asc")).toBe("");
  });

  it("leaves out a blank search, even with spaces", () => {
    expect(write("   ", "name", "asc")).toBe("");
  });

  it("writes a trimmed search", () => {
    expect(write("  react ", "name", "asc")).toBe("q=react");
  });

  it("writes only dir for Name Z–A", () => {
    expect(write("", "name", "desc")).toBe("dir=desc");
  });

  it("writes only sort for the first direction of another sort", () => {
    expect(write("", "sets", "desc")).toBe("sort=sets");
  });

  it("writes sort and dir for the second direction of another sort", () => {
    expect(write("", "sets", "asc")).toBe("sort=sets&dir=asc");
  });

  it("puts q first", () => {
    expect(write("js", "sets", "asc")).toBe("q=js&sort=sets&dir=asc");
  });

  it("round-trips every option, with and without a search", () => {
    for (const o of OPTIONS) {
      for (const query of ["", "js"]) {
        const written = write(query, o.sort, o.direction);
        expect(parse(written)).toEqual({
          query,
          sort: o.sort,
          direction: o.direction,
        });
      }
    }
  });
});

describe("useListQuery", () => {
  function setup(start: string) {
    function wrapper({ children }: { children: ReactNode }) {
      return (
        <MemoryRouter initialEntries={["/before", start]} initialIndex={1}>
          {children}
        </MemoryRouter>
      );
    }
    return renderHook(
      () => {
        const [list, update] = useListQuery(OPTIONS);
        const location = useLocation();
        const navigate = useNavigate();
        return { list, update, location, navigate };
      },
      { wrapper },
    );
  }

  it("reads the list from the URL", () => {
    const { result } = setup("/x?q=js&sort=sets");
    expect(result.current.list).toEqual({
      query: "js",
      sort: "sets",
      direction: "desc",
    });
  });

  it("merges a change into the list and writes the URL", () => {
    const { result } = setup("/x?q=js&sort=sets&dir=asc");
    act(() => result.current.update({ query: "react" }));
    expect(result.current.location.search).toBe("?q=react&sort=sets&dir=asc");
    expect(result.current.list.query).toBe("react");
    act(() => result.current.update({ sort: "name", direction: "asc" }));
    expect(result.current.location.search).toBe("?q=react");
  });

  it("clears the URL when everything returns to the default", () => {
    const { result } = setup("/x?q=js");
    act(() => result.current.update({ query: "" }));
    expect(result.current.location.search).toBe("");
  });

  it("replaces the history entry instead of adding one", () => {
    const { result } = setup("/x");
    act(() => result.current.update({ query: "a" }));
    act(() => result.current.update({ query: "ab" }));
    expect(result.current.location.search).toBe("?q=ab");
    act(() => result.current.navigate(-1));
    expect(result.current.location.pathname).toBe("/before");
  });
});
