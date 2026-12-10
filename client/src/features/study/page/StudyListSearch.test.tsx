import { describe, expect, it } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  Outlet,
  useLocation,
  useNavigate,
  type RouteObject,
} from "react-router";
import { renderRoutes, STUDENT } from "../../../test/renderWithProviders";
import { testRoute } from "../../test/testRoute";
import { SUBJECTS } from "../data/mockStudyData";
import { studyRoute } from "../studyRoute";

// Search and sort on the student lists: the subjects on /study and /test,
// and a subject's sets on /study/:subjectId and /test/:subjectId. Both
// sections share the lists, so each case runs on both. Real timers: a search
// runs 300 ms after typing stops, well inside waitFor's wait.
//
// Mock content: JavaScript (3 sets), React.js (2), Node.js (1), SQL (1).
// JavaScript's sets: Variables & Scope (5 questions), Closures (4),
// Promises & Async (5).

// A probe above the routes: prints the URL and has the browser's Back.
function Probe() {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  return (
    <>
      <pre>{`URL ${pathname}${search}`}</pre>
      <button type="button" onClick={() => void navigate(-1)}>
        Browser back
      </button>
      <Outlet />
    </>
  );
}

const url = () => screen.getByText(/^URL /).textContent;
const sortMenu = () => screen.getByRole("combobox", { name: "Sort by" });
const menuLabels = () =>
  within(sortMenu())
    .getAllByRole("option")
    .map((o) => o.textContent);
const selected = () =>
  (sortMenu() as HTMLSelectElement).selectedOptions[0].textContent;
const sidebar = () => screen.getByRole("navigation", { name: "Subjects" });
const goBack = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole("button", { name: "Browser back" }));

const SUBJECTS_AZ = ["JavaScript", "Node.js", "React.js", "SQL"];
const JS_SETS_AZ = ["Closures", "Promises & Async", "Variables & Scope"];

describe.each([
  { section: "Study", base: "/study", route: studyRoute },
  { section: "Test", base: "/test", route: testRoute },
])("$section search and sort", ({ base, route }) => {
  const routes: RouteObject[] = [{ element: <Probe />, children: [route] }];

  async function open(path: string) {
    await renderRoutes(routes, { route: path, user: STUDENT });
    return userEvent.setup();
  }

  // The list's own region, found each time.
  const list = (name: "Subjects" | "Sets") =>
    screen.getByRole("region", { name });
  const rows = (name: "Subjects" | "Sets") =>
    within(list(name))
      .getAllByRole("heading", { level: 3 })
      .map((h) => h.textContent);
  const searchBox = (what: "subjects" | "sets") =>
    screen.getByRole("searchbox", { name: `Search ${what}` });
  const count = (name: "Subjects" | "Sets", text: string) =>
    waitFor(() => within(list(name)).getByText(text));

  describe("subjects", () => {
    it("lists subjects A–Z by default, with a count, an empty search box and the four sorts", async () => {
      await open(base);
      expect(rows("Subjects")).toEqual(SUBJECTS_AZ);
      expect(within(list("Subjects")).getByText("4 subjects")).toHaveAttribute(
        "aria-live",
        "polite",
      );
      expect(searchBox("subjects")).toHaveValue("");
      expect(searchBox("subjects")).toHaveAttribute(
        "placeholder",
        "Search subjects",
      );
      expect(menuLabels()).toEqual([
        "Sort: Name A–Z",
        "Sort: Name Z–A",
        "Sort: Most sets",
        "Sort: Fewest sets",
      ]);
      expect(selected()).toBe("Sort: Name A–Z");
      expect(url()).toBe(`URL ${base}`);
    });

    it("filters by name ignoring case and spaces, and updates the count", async () => {
      const user = await open(base);
      await user.type(searchBox("subjects"), "  JS ");
      await count("Subjects", "2 subjects");
      expect(rows("Subjects")).toEqual(["Node.js", "React.js"]);
    });

    it("says '1 subject' for a single match", async () => {
      const user = await open(base);
      await user.type(searchBox("subjects"), "sql");
      await count("Subjects", "1 subject");
      expect(rows("Subjects")).toEqual(["SQL"]);
    });

    it("says nothing matches, using the trimmed text, with no cards", async () => {
      const user = await open(base);
      await user.type(searchBox("subjects"), " cobol ");
      expect(
        await screen.findByText("No subjects match “cobol”."),
      ).toBeInTheDocument();
      expect(screen.getByText("0 subjects")).toBeInTheDocument();
      expect(
        within(list("Subjects")).queryByRole("heading", { level: 3 }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByText("There are no subjects yet."),
      ).not.toBeInTheDocument();
    });

    it("sorts Z–A, most sets and fewest sets, with ties by name A–Z", async () => {
      const user = await open(base);
      await user.selectOptions(sortMenu(), "Sort: Name Z–A");
      await waitFor(() =>
        expect(rows("Subjects")).toEqual([
          "SQL",
          "React.js",
          "Node.js",
          "JavaScript",
        ]),
      );
      await user.selectOptions(sortMenu(), "Sort: Most sets");
      await waitFor(() =>
        expect(rows("Subjects")).toEqual([
          "JavaScript",
          "React.js",
          "Node.js",
          "SQL",
        ]),
      );
      await user.selectOptions(sortMenu(), "Sort: Fewest sets");
      await waitFor(() =>
        expect(rows("Subjects")).toEqual([
          "Node.js",
          "SQL",
          "React.js",
          "JavaScript",
        ]),
      );
      expect(selected()).toBe("Sort: Fewest sets");
      expect(url()).toBe(`URL ${base}?sort=sets&dir=asc`);
    });

    it("keeps the sort when the search changes, and the search when the sort changes", async () => {
      const user = await open(base);
      await user.selectOptions(sortMenu(), "Sort: Name Z–A");
      await waitFor(() => expect(rows("Subjects")[0]).toBe("SQL"));
      await user.type(searchBox("subjects"), "js");
      await count("Subjects", "2 subjects");
      expect(rows("Subjects")).toEqual(["React.js", "Node.js"]);
      expect(selected()).toBe("Sort: Name Z–A");
    });

    it("keeps the search and sort in the URL, leaving defaults out", async () => {
      const user = await open(base);
      await user.type(searchBox("subjects"), "js");
      await waitFor(() => expect(url()).toBe(`URL ${base}?q=js`));
      await user.selectOptions(sortMenu(), "Sort: Most sets");
      await waitFor(() => expect(url()).toBe(`URL ${base}?q=js&sort=sets`));
      await user.selectOptions(sortMenu(), "Sort: Name Z–A");
      await waitFor(() => expect(url()).toBe(`URL ${base}?q=js&dir=desc`));
      await user.selectOptions(sortMenu(), "Sort: Name A–Z");
      await user.clear(searchBox("subjects"));
      await waitFor(() => expect(url()).toBe(`URL ${base}`));
    });

    it("loads the search and sort straight from the URL", async () => {
      await open(`${base}?q=react&sort=sets`);
      expect(searchBox("subjects")).toHaveValue("react");
      expect(selected()).toBe("Sort: Most sets");
      expect(rows("Subjects")).toEqual(["React.js"]);
      expect(screen.getByText("1 subject")).toBeInTheDocument();
    });

    it("reads ?sort=sets without a direction as Most sets", async () => {
      await open(`${base}?sort=sets`);
      expect(selected()).toBe("Sort: Most sets");
      expect(rows("Subjects")[0]).toBe("JavaScript");
    });

    it("shows the default sort for an unknown sort or direction", async () => {
      await open(`${base}?sort=bogus&dir=desc`);
      expect(selected()).toBe("Sort: Name A–Z");
      expect(rows("Subjects")).toEqual(SUBJECTS_AZ);
    });

    it("leaves the page on Back instead of stepping through searches", async () => {
      const user = await open(`${base}/javascript`);
      // Go to the subject list, then search twice.
      await user.click(
        within(sidebar()).getByRole("link", { name: /^SUBJECTS/ }),
      );
      await screen.findByRole("region", { name: "Subjects" });
      await user.type(searchBox("subjects"), "js");
      await waitFor(() => expect(url()).toBe(`URL ${base}?q=js`));
      await user.selectOptions(sortMenu(), "Sort: Most sets");
      await waitFor(() => expect(url()).toBe(`URL ${base}?q=js&sort=sets`));

      await goBack(user);
      await waitFor(() => expect(url()).toBe(`URL ${base}/javascript`));
    });

    it("returns from a subject to the same search and sort, with the text in the box", async () => {
      const user = await open(`${base}?q=js&sort=sets`);
      await user.click(
        within(list("Subjects")).getByRole("link", { name: "React.js" }),
      );
      await screen.findByRole("heading", { level: 1, name: "React.js" });
      expect(url()).toBe(`URL ${base}/react`);

      await goBack(user);
      await screen.findByRole("region", { name: "Subjects" });
      expect(url()).toBe(`URL ${base}?q=js&sort=sets`);
      expect(searchBox("subjects")).toHaveValue("js");
      expect(selected()).toBe("Sort: Most sets");
      expect(rows("Subjects")).toEqual(["React.js", "Node.js"]);
    });

    it("shows the text in the box when Back changes the search from outside", async () => {
      const user = await open(base);
      await user.click(
        within(list("Subjects")).getByRole("link", { name: "SQL" }),
      );
      await screen.findByRole("heading", { level: 1, name: "SQL" });
      // The sidebar link has no ?q=, so the list starts empty again.
      await user.click(
        within(sidebar()).getByRole("link", { name: /^SUBJECTS/ }),
      );
      await screen.findByRole("region", { name: "Subjects" });
      expect(searchBox("subjects")).toHaveValue("");
      await user.type(searchBox("subjects"), "sql");
      await count("Subjects", "1 subject");
      await goBack(user);
      await screen.findByRole("heading", { level: 1, name: "SQL" });
      await goBack(user);
      await screen.findByRole("region", { name: "Subjects" });
      expect(searchBox("subjects")).toHaveValue("");
      expect(rows("Subjects")).toEqual(SUBJECTS_AZ);
    });

    it("shows the subject count under the heading, not only to screen readers", async () => {
      await open(base);
      expect(within(list("Subjects")).getByText("4 subjects")).not.toHaveClass(
        "sr-only",
      );
    });

    it("clears the box and the list when the sidebar opens the plain list while it's on screen", async () => {
      const user = await open(`${base}?q=js&sort=sets`);
      expect(searchBox("subjects")).toHaveValue("js");
      await user.click(
        within(sidebar()).getByRole("link", { name: /^SUBJECTS/ }),
      );
      await waitFor(() => expect(url()).toBe(`URL ${base}`));
      expect(searchBox("subjects")).toHaveValue("");
      expect(selected()).toBe("Sort: Name A–Z");
      expect(rows("Subjects")).toEqual(SUBJECTS_AZ);
      expect(within(list("Subjects")).getByText("4 subjects")).toBeVisible();
    });

    it("never filters or reorders the sidebar", async () => {
      const user = await open(base);
      await user.selectOptions(sortMenu(), "Sort: Name Z–A");
      await user.type(searchBox("subjects"), "sql");
      await count("Subjects", "1 subject");
      const names = within(sidebar())
        .getAllByRole("link", { name: /^[A-Za-z.]+$/ })
        .map((a) => a.textContent);
      expect(names).toEqual(SUBJECTS.map((s) => s.name));
      expect(
        within(sidebar()).getByRole("link", { name: /^SUBJECTS · 4$/ }),
      ).toBeInTheDocument();
    });
  });

  describe("a subject's sets", () => {
    const javascript = `${base}/javascript`;

    it("lists sets A–Z by default in a region named Sets, with an announced count and four sorts", async () => {
      await open(javascript);
      // The Sets heading names the region; the count is read out but not
      // shown.
      expect(
        within(list("Sets")).getByRole("heading", { level: 2, name: "Sets" }),
      ).toBeInTheDocument();
      expect(rows("Sets")).toEqual(JS_SETS_AZ);
      expect(within(list("Sets")).getByText("3 sets")).toHaveAttribute(
        "aria-live",
        "polite",
      );
      expect(within(list("Sets")).getByText("3 sets")).toHaveClass("sr-only");
      expect(searchBox("sets")).toHaveValue("");
      expect(menuLabels()).toEqual([
        "Sort: Name A–Z",
        "Sort: Name Z–A",
        "Sort: Most questions",
        "Sort: Fewest questions",
      ]);
      expect(selected()).toBe("Sort: Name A–Z");
    });

    it("filters sets by name only within this subject, ignoring case", async () => {
      const user = await open(javascript);
      await user.type(searchBox("sets"), " ASYNC ");
      await count("Sets", "1 set");
      expect(rows("Sets")).toEqual(["Promises & Async"]);
      expect(url()).toBe(`URL ${javascript}?q=ASYNC`);
    });

    it("doesn't match descriptions or other subjects' sets, and says none match", async () => {
      const user = await open(javascript);
      await user.type(searchBox("sets"), "hooks");
      expect(
        await screen.findByText("No sets match “hooks”."),
      ).toBeInTheDocument();
      expect(screen.getByText("0 sets")).toBeInTheDocument();
      expect(
        screen.queryByText("There are no sets yet."),
      ).not.toBeInTheDocument();
    });

    it("sorts Z–A, most and fewest questions, with ties by name A–Z", async () => {
      const user = await open(javascript);
      await user.selectOptions(sortMenu(), "Sort: Name Z–A");
      await waitFor(() =>
        expect(rows("Sets")).toEqual([
          "Variables & Scope",
          "Promises & Async",
          "Closures",
        ]),
      );
      await user.selectOptions(sortMenu(), "Sort: Most questions");
      await waitFor(() =>
        expect(rows("Sets")).toEqual([
          "Promises & Async",
          "Variables & Scope",
          "Closures",
        ]),
      );
      await user.selectOptions(sortMenu(), "Sort: Fewest questions");
      await waitFor(() =>
        expect(rows("Sets")).toEqual([
          "Closures",
          "Promises & Async",
          "Variables & Scope",
        ]),
      );
      expect(url()).toBe(`URL ${javascript}?sort=questions&dir=asc`);
    });

    it("writes Name Z–A as ?dir=desc", async () => {
      const user = await open(javascript);
      await user.selectOptions(sortMenu(), "Sort: Name Z–A");
      await waitFor(() => expect(url()).toBe(`URL ${javascript}?dir=desc`));
    });

    it("reads ?sort=questions without a direction as Most questions", async () => {
      await open(`${javascript}?sort=questions`);
      expect(selected()).toBe("Sort: Most questions");
      expect(rows("Sets")[2]).toBe("Closures");
    });

    it("loads the search and sort straight from the URL", async () => {
      await open(`${javascript}?q=%26&sort=questions&dir=asc`);
      expect(searchBox("sets")).toHaveValue("&");
      expect(selected()).toBe("Sort: Fewest questions");
      expect(rows("Sets")).toEqual(["Promises & Async", "Variables & Scope"]);
    });

    it("returns from a set to the same search and sort, with the text in the box", async () => {
      const user = await open(`${javascript}?q=clos&sort=questions`);
      await user.click(
        within(list("Sets")).getByRole("link", { name: "Closures" }),
      );
      await screen.findByRole("heading", { level: 1, name: "Closures" });

      await goBack(user);
      await screen.findByRole("region", { name: "Sets" });
      expect(url()).toBe(`URL ${javascript}?q=clos&sort=questions`);
      expect(searchBox("sets")).toHaveValue("clos");
      expect(selected()).toBe("Sort: Most questions");
      expect(rows("Sets")).toEqual(["Closures"]);
    });

    it("leaves the subject on Back instead of stepping through searches", async () => {
      const user = await open(base);
      await user.click(
        within(list("Subjects")).getByRole("link", { name: "JavaScript" }),
      );
      await screen.findByRole("region", { name: "Sets" });
      await user.type(searchBox("sets"), "c");
      await waitFor(() => expect(url()).toBe(`URL ${javascript}?q=c`));
      await user.selectOptions(sortMenu(), "Sort: Most questions");
      await waitFor(() =>
        expect(url()).toBe(`URL ${javascript}?q=c&sort=questions`),
      );
      await goBack(user);
      await waitFor(() => expect(url()).toBe(`URL ${base}`));
    });

    it("starts another subject from the sidebar with no search and the default sort", async () => {
      const user = await open(`${javascript}?q=clos&sort=questions`);
      await user.click(
        within(sidebar()).getByRole("link", { name: "React.js" }),
      );
      await screen.findByRole("heading", { level: 1, name: "React.js" });
      expect(url()).toBe(`URL ${base}/react`);
      expect(searchBox("sets")).toHaveValue("");
      expect(selected()).toBe("Sort: Name A–Z");
      expect(rows("Sets")).toEqual(["Hooks", "Rendering"]);
    });

    it("clears the box and the sets when the sidebar opens this subject again without a search", async () => {
      const user = await open(`${javascript}?q=clos&dir=desc`);
      expect(searchBox("sets")).toHaveValue("clos");
      expect(rows("Sets")).toEqual(["Closures"]);
      await user.click(
        within(sidebar()).getByRole("link", { name: "JavaScript" }),
      );
      await waitFor(() => expect(url()).toBe(`URL ${javascript}`));
      expect(searchBox("sets")).toHaveValue("");
      expect(selected()).toBe("Sort: Name A–Z");
      expect(rows("Sets")).toEqual(JS_SETS_AZ);
    });

    it("doesn't filter or reorder the sidebar's sets", async () => {
      const user = await open(javascript);
      await user.selectOptions(sortMenu(), "Sort: Most questions");
      await user.type(searchBox("sets"), "clos");
      await count("Sets", "1 set");
      const names = within(sidebar())
        .getAllByRole("link")
        .map((a) => a.textContent ?? "");
      const at = (title: string) => names.findIndex((t) => t.startsWith(title));
      // Data order: Variables & Scope, Closures, Promises & Async.
      expect(at("Variables & Scope")).toBeGreaterThan(-1);
      expect(at("Variables & Scope")).toBeLessThan(at("Closures"));
      expect(at("Closures")).toBeLessThan(at("Promises & Async"));
    });
  });
});

describe("the sidebar's set counts", () => {
  it("read as 'N questions' to a screen reader, with a space before the word", async () => {
    await renderRoutes([studyRoute], {
      route: "/study/javascript",
      user: STUDENT,
    });
    // The count and the word are separate text; the name ends "4 questions"
    // (not "4questions").
    expect(
      within(sidebar()).getByRole("link", { name: /^Closures.*4 questions$/ }),
    ).toBeInTheDocument();
    expect(
      within(sidebar()).getByRole("link", {
        name: /^Variables & Scope.*5 questions$/,
      }),
    ).toBeInTheDocument();
  });
});

describe("the study list for a guest", () => {
  it("can search and sort too", async () => {
    await renderRoutes([studyRoute], { route: "/study" });
    const user = userEvent.setup();
    await user.selectOptions(sortMenu(), "Sort: Name Z–A");
    await waitFor(() =>
      expect(
        within(screen.getByRole("region", { name: "Subjects" }))
          .getAllByRole("heading", { level: 3 })
          .map((h) => h.textContent)[0],
      ).toBe("SQL"),
    );
  });
});
