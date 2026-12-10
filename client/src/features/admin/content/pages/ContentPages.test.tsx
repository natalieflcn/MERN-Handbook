import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  Link,
  Outlet,
  useLocation,
  useNavigate,
  type InitialEntry,
  type RouteObject,
} from "react-router";
import { renderRoutes } from "../../../../test/renderWithProviders";
import type { User } from "../../../auth/AuthContext";
import AdminLayout from "../../../../components/layouts/AdminLayout";
import RouteError from "../../../../router/RouteError";
import { RequireRole } from "../../../../router/guards";
import AdminRoutes from "../../../../router/AdminRoutes";
import * as contentApi from "../../../content/contentApi";
import { ContentError } from "../../../content/contentApi";
import { MAX_CARDS_PER_SET } from "../../../content/types";
import { NOTICE_MS } from "../useNotice";
import { SUBJECTS } from "../../../study/data/mockStudyData";

// The admin group as AppRouter builds it (guard, AdminLayout, then a
// pathless RouteError boundary), with the real AdminRoutes and loaders, so
// 404s render inside the admin layout like in the app. A small probe above
// it prints the current URL, to check where the pages navigate and that
// page numbers stay out of the URL.

const ADMIN: User = {
  id: "a1",
  name: "Test Admin",
  email: "admin@example.com",
  role: "admin",
  joinedAt: new Date(2026, 10, 2).getTime(),
};

function UrlProbe() {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  return (
    <>
      <pre>{`URL ${pathname}${search}`}</pre>
      {/* The browser's Back button. */}
      <button type="button" onClick={() => void navigate(-1)}>
        Browser back
      </button>
      <Outlet />
    </>
  );
}

const routes: RouteObject[] = [
  {
    element: <UrlProbe />,
    children: [
      {
        path: "/admin",
        element: <RequireRole role="admin" />,
        children: [
          {
            element: <AdminLayout />,
            children: [{ errorElement: <RouteError />, children: AdminRoutes }],
          },
        ],
      },
      { path: "/login", element: <h1>Login</h1> },
      { path: "/unauthorized", element: <h1>Unauthorized</h1> },
    ],
  },
];

beforeEach(() => {
  contentApi.resetMockContent();
});

async function render(route: string, user: User | null = ADMIN) {
  await renderRoutes(routes, { route, user });
  return userEvent.setup();
}

// ---- Seed data and setup ---------------------------------------------

const javascript = SUBJECTS[0];
const scope = javascript.sets[0];
const closures = javascript.sets[1];
const cardTotal = (subject: (typeof SUBJECTS)[number]) =>
  subject.sets.reduce((sum, set) => sum + set.cards.length, 0);
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
// Subjects and sets list by name (title) A–Z, ignoring case, by default.
function alphabetical<T>(rows: readonly T[], name: (row: T) => string): T[] {
  return [...rows].sort((a, b) =>
    name(a).localeCompare(name(b), undefined, { sensitivity: "base" }),
  );
}
const subjectNamesAZ = alphabetical(SUBJECTS, (s) => s.name).map((s) => s.name);
const setTitlesAZ = (subject: (typeof SUBJECTS)[number]) =>
  alphabetical(subject.sets, (s) => s.name).map((s) => s.name);

// Adds subjects "Extra 1", "Extra 2", … until there are `total`.
async function growSubjectsTo(total: number) {
  let count = (await contentApi.listSubjects(1)).total;
  while (count < total) {
    count++;
    await contentApi.createSubject({
      name: `Extra ${count - SUBJECTS.length}`,
      description: "More.",
    });
  }
}

// Adds cards "Question N?" / "Answer N." to a set until it holds `total`
// (N is the card's position in the set).
async function fillSet(subjectId: string, setId: string, total: number) {
  let count = await cardsIn(subjectId, setId);
  while (count < total) {
    const n = count + 1;
    await contentApi.createCard(subjectId, setId, {
      question: `Question ${n}?`,
      answer: `Answer ${n}.`,
    });
    count = await cardsIn(subjectId, setId);
  }
}

// How many cards a set holds (by ids).
async function cardsIn(subjectId: string, setId: string) {
  return (await contentApi.listCards(subjectId, setId, 1)).total;
}

// Lookups by slug, the way the pages' URLs name content.
const subjectAt = (slug: string) => contentApi.findSubjectBySlug(slug);

// Holds a mocked request until the test lets it go.
function gate() {
  let release: () => void = () => {};
  const promise = new Promise<void>((resolve) => (release = resolve));
  return { promise, release: () => release() };
}

// ---- Queries ----------------------------------------------------------

const heading = (name: string) =>
  screen.findByRole("heading", { level: 1, name });
const url = () => screen.getByText(/^URL /).textContent;
// The page's own header (back link, h1, status badge, description, notice).
const pageHeader = () =>
  screen.getByRole("heading", { level: 1 }).closest("header") as HTMLElement;
const notice = () => within(pageHeader()).getByRole("status");
const region = (name: string) => screen.getByRole("region", { name });
const tableIn = (name: string) => within(region(name)).getByRole("table");
// The table row whose header cell links to `name`.
const rowFor = (listName: string, name: string) =>
  within(tableIn(listName))
    .getByRole("link", { name })
    .closest("tr") as HTMLElement;
const rowNames = (listName: string) =>
  within(tableIn(listName))
    .getAllByRole("rowheader")
    .map((th) => within(th).getByRole("link").textContent);
// The cards' <ol> (the pagination's list comes after it).
const cardItems = () =>
  within(within(region("Cards")).getAllByRole("list")[0]).getAllByRole(
    "listitem",
  );
// The one dialog that's open (closed ones are hidden).
const dialog = () => screen.getByRole("dialog");
const pages = (name: string) => screen.getByRole("navigation", { name });
// A row's Edit link and Delete button, found inside the row. Their full
// accessible names ("Edit JavaScript", "Delete card 3") have their own
// tests, so the delete and edit flows don't depend on them.
const editIn = (row: HTMLElement) =>
  within(row).getByRole("link", { name: /^Edit/ });
const deleteIn = (row: HTMLElement) =>
  within(row).getByRole("button", { name: /^Delete/ });
const subjectRow = (name: string) => rowFor("All Subjects", name);
// The card shown with number `n`.
const cardRow = (n: number) => {
  const item = cardItems().find((li) =>
    within(li).queryByText(String(n), { exact: true }),
  );
  if (!item) throw new Error(`No card numbered ${n} on this page.`);
  return item;
};

describe("admin nav", () => {
  it("shows Subjects linking to /admin/content and Dashboard linking to /admin/dashboard", async () => {
    await render("/admin/content");
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(within(nav).getByRole("link", { name: "Subjects" })).toHaveAttribute(
      "href",
      "/admin/content",
    );
    expect(
      within(nav).getByRole("link", { name: "Dashboard" }),
    ).toHaveAttribute("href", "/admin/dashboard");
    expect(
      within(nav).queryByRole("link", { name: "Sets" }),
    ).not.toBeInTheDocument();
  });

  it("opens the Subjects page from the nav", async () => {
    const user = await render("/admin/dashboard");
    await user.click(
      within(screen.getByRole("navigation", { name: "Main" })).getByRole(
        "link",
        { name: "Subjects" },
      ),
    );
    expect(await heading("Subjects")).toBeInTheDocument();
  });
});

describe("access", () => {
  it("sends guests to login", async () => {
    await render("/admin/content", null);
    expect(await heading("Login")).toBeInTheDocument();
  });

  it("doesn't let a student see the content pages", async () => {
    for (const route of [
      "/admin/content/javascript",
      `/admin/content/javascript/${scope.id}/edit`,
      `/admin/content/javascript/${scope.id}/cards/new`,
    ]) {
      await render(route, { ...ADMIN, role: "student" });
      expect(await heading("Unauthorized")).toBeInTheDocument();
      document.body.innerHTML = "";
    }
  });
});

describe("Subjects page", () => {
  it("lists every subject with its status, set count and card count", async () => {
    await render("/admin/content");
    expect(await heading("Subjects")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "All Subjects" }),
    ).toBeInTheDocument();
    expect(screen.getByText(`${SUBJECTS.length} subjects`)).toBeInTheDocument();
    expect(
      within(tableIn("All Subjects"))
        .getAllByRole("columnheader")
        .map((th) => th.textContent),
    ).toEqual(["SUBJECT", "STATUS", "SETS", "CARDS", "Actions"]);

    for (const subject of SUBJECTS) {
      const row = rowFor("All Subjects", subject.name);
      expect(
        within(row).getByRole("link", { name: subject.name }),
      ).toHaveAttribute("href", `/admin/content/${subject.id}`);
      const cells = within(row).getAllByRole("cell");
      expect(cells[0]).toHaveTextContent("Published");
      expect(cells[1]).toHaveTextContent(String(subject.sets.length));
      expect(cells[2]).toHaveTextContent(String(cardTotal(subject)));
    }
  });

  it("keeps the Actions column heading for screen readers only", async () => {
    await render("/admin/content");
    await heading("Subjects");
    const actions = within(tableIn("All Subjects")).getByRole("columnheader", {
      name: "Actions",
    });
    expect(within(actions).getByText("Actions")).toHaveClass("sr-only");
  });

  it("gives each row an Edit link and a Delete button named after the subject", async () => {
    await render("/admin/content");
    await heading("Subjects");
    for (const subject of SUBJECTS) {
      const row = subjectRow(subject.name);
      expect(editIn(row)).toHaveAttribute(
        "href",
        `/admin/content/${subject.id}/edit`,
      );
      expect(editIn(row)).toHaveAccessibleName(`Edit ${subject.name}`);
      expect(deleteIn(row)).toHaveAccessibleName(`Delete ${subject.name}`);
    }
  });

  it("opens a subject's edit page from its row", async () => {
    const user = await render("/admin/content");
    await heading("Subjects");
    await user.click(editIn(subjectRow("SQL")));
    expect(await heading("Edit SQL")).toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toHaveValue("SQL");
  });

  it("links New subject to /admin/content/new", async () => {
    const user = await render("/admin/content");
    const link = await screen.findByRole("link", { name: "New subject" });
    expect(link).toHaveAttribute("href", "/admin/content/new");
    await user.click(link);
    expect(await heading("New Subject")).toBeInTheDocument();
  });

  it("starts with an empty notice", async () => {
    await render("/admin/content");
    await heading("Subjects");
    expect(notice()).toBeEmptyDOMElement();
  });

  it("says so when there are no subjects", async () => {
    for (const subject of SUBJECTS) {
      await contentApi.deleteSubject(subject.id);
    }
    await render("/admin/content");
    await heading("Subjects");
    expect(screen.getByText("0 subjects")).toBeInTheDocument();
    expect(
      screen.getByText("No subjects yet. Create one to start adding sets."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });
});

describe("pagination", () => {
  it("shows no page buttons for exactly ten subjects", async () => {
    await growSubjectsTo(10);
    await render("/admin/content");
    await heading("Subjects");
    expect(rowNames("All Subjects")).toHaveLength(10);
    expect(screen.getByText("10 subjects")).toBeInTheDocument();
    expect(
      screen.queryByRole("navigation", { name: "All Subjects pages" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/^Showing/)).not.toBeInTheDocument();
  });

  it("shows ten subjects a page, with page buttons once there are eleven or more", async () => {
    await growSubjectsTo(12);
    await render("/admin/content");
    await heading("Subjects");

    // Name A–Z: Extra 1–8, then the seeded subjects.
    expect(rowNames("All Subjects")).toEqual([
      "Extra 1",
      "Extra 2",
      "Extra 3",
      "Extra 4",
      "Extra 5",
      "Extra 6",
      "Extra 7",
      "Extra 8",
      ...subjectNamesAZ.slice(0, 2),
    ]);
    expect(screen.getByText("12 subjects")).toBeInTheDocument();
    expect(screen.getByText("Showing 1 – 10")).toBeInTheDocument();

    const nav = pages("All Subjects pages");
    expect(
      within(nav).getByRole("button", { name: "Previous" }),
    ).toHaveAttribute("aria-disabled", "true");
    expect(within(nav).getByRole("button", { name: "Page 1" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(
      within(nav).getByRole("button", { name: "Page 2" }),
    ).not.toHaveAttribute("aria-current");
    expect(within(nav).getByRole("button", { name: "Next" })).toHaveAttribute(
      "aria-disabled",
      "false",
    );
  });

  it("goes to another page without putting the page in the URL", async () => {
    await growSubjectsTo(12);
    const user = await render("/admin/content");
    await heading("Subjects");
    const nav = pages("All Subjects pages");
    expect(within(nav).getByRole("button", { name: "Next" })).toHaveAttribute(
      "data-page",
      "2",
    );

    await user.click(within(nav).getByRole("button", { name: "Next" }));
    expect(await screen.findByText("Showing 11 – 12")).toBeInTheDocument();
    expect(rowNames("All Subjects")).toEqual(["React.js", "SQL"]);
    expect(within(nav).getByRole("button", { name: "Page 2" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(nav).getByRole("button", { name: "Next" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(
      within(nav).getByRole("button", { name: "Previous" }),
    ).toHaveAttribute("aria-disabled", "false");
    expect(url()).toBe("URL /admin/content");

    // Next on the last page does nothing.
    await user.click(within(nav).getByRole("button", { name: "Next" }));
    expect(rowNames("All Subjects")).toEqual(["React.js", "SQL"]);

    await user.click(within(nav).getByRole("button", { name: "Page 1" }));
    expect(await screen.findByText("Showing 1 – 10")).toBeInTheDocument();
    expect(rowNames("All Subjects")[0]).toBe("Extra 1");
    expect(url()).toBe("URL /admin/content");
  });

  it("pages a subject's sets", async () => {
    for (let n = 1; n <= 10; n++) {
      await contentApi.createSet("javascript", {
        name: `Extra ${n}`,
        description: "More.",
      });
    }
    const total = javascript.sets.length + 10;
    const user = await render("/admin/content/javascript");
    await heading(javascript.name);
    expect(screen.getByText(`${total} sets`)).toBeInTheDocument();
    expect(rowNames("Sets")).toHaveLength(10);

    await user.click(
      within(pages("Sets pages")).getByRole("button", { name: "Page 2" }),
    );
    expect(
      await screen.findByText(`Showing 11 – ${total}`),
    ).toBeInTheDocument();
    // Title A–Z, numbers by value: Closures, Extra 1 … Extra 9, then
    // Extra 10 and the other two seeded sets.
    expect(rowNames("Sets")).toEqual([
      "Extra 10",
      "Promises & Async",
      "Variables & Scope",
    ]);
    expect(url()).toBe("URL /admin/content/javascript");
  });

  it("numbers a set's cards across pages, so page 2 starts at 11", async () => {
    await fillSet("javascript", scope.id, 25);
    const user = await render(`/admin/content/javascript/${scope.id}`);
    await heading(scope.name);
    expect(screen.getByText("25 of 30")).toBeInTheDocument();
    expect(screen.getByText("Showing 1 – 10")).toBeInTheDocument();
    expect(cardItems()).toHaveLength(10);

    await user.click(
      within(pages("Cards pages")).getByRole("button", { name: "Page 2" }),
    );
    expect(await screen.findByText("Showing 11 – 20")).toBeInTheDocument();
    const items = cardItems();
    expect(items).toHaveLength(10);
    expect(within(items[0]).getByText("11")).toBeInTheDocument();
    expect(items[0]).toHaveTextContent("Question 11?");
    expect(within(items[9]).getByText("20")).toBeInTheDocument();
    const cardEleven = (await contentApi.listCards("javascript", scope.id, 2))
      .items[0];
    expect(editIn(items[0])).toHaveAttribute(
      "href",
      `/admin/content/javascript/${scope.id}/cards/${cardEleven.id}/edit`,
    );

    await user.click(
      within(pages("Cards pages")).getByRole("button", { name: "Next" }),
    );
    expect(await screen.findByText("Showing 21 – 25")).toBeInTheDocument();
    expect(cardItems()).toHaveLength(5);
    expect(url()).toBe(`URL /admin/content/javascript/${scope.id}`);
  });
});

describe("Subject page", () => {
  it("shows the subject's header, its sets with card counts out of 30, and the actions", async () => {
    await render("/admin/content/javascript");
    expect(await heading(javascript.name)).toBeInTheDocument();
    expect(pageHeader()).toHaveTextContent(javascript.description);
    expect(within(pageHeader()).getByText("Published")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Back to Subjects" }),
    ).toHaveAttribute("href", "/admin/content");
    expect(screen.getByRole("link", { name: "Add set" })).toHaveAttribute(
      "href",
      "/admin/content/javascript/new",
    );
    expect(screen.getByRole("link", { name: "Edit subject" })).toHaveAttribute(
      "href",
      "/admin/content/javascript/edit",
    );

    expect(
      screen.getByText(plural(javascript.sets.length, "set")),
    ).toBeInTheDocument();
    expect(
      within(tableIn("Sets"))
        .getAllByRole("columnheader")
        .map((th) => th.textContent),
    ).toEqual(["SET", "STATUS", "CARDS", "Actions"]);

    for (const set of javascript.sets) {
      const row = rowFor("Sets", set.name);
      expect(within(row).getByRole("link", { name: set.name })).toHaveAttribute(
        "href",
        `/admin/content/javascript/${set.id}`,
      );
      expect(row).toHaveTextContent(set.description);
      const cells = within(row).getAllByRole("cell");
      expect(cells[0]).toHaveTextContent("Published");
      expect(cells[1]).toHaveTextContent(`${set.cards.length} / 30`);
      expect(editIn(row)).toHaveAttribute(
        "href",
        `/admin/content/javascript/${set.id}/edit`,
      );
      expect(deleteIn(row)).toBeInTheDocument();
    }

    // A lone button at the bottom, with no "Delete Subject" section.
    expect(
      screen.getByRole("button", { name: "Delete this subject" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Delete Subject" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Delete Subject" }),
    ).not.toBeInTheDocument();
  });

  it("names each set's Edit and Delete after the set", async () => {
    await render("/admin/content/javascript");
    await heading(javascript.name);
    for (const set of javascript.sets) {
      const row = rowFor("Sets", set.name);
      expect(editIn(row)).toHaveAccessibleName(`Edit ${set.name}`);
      expect(deleteIn(row)).toHaveAccessibleName(`Delete ${set.name}`);
    }
  });

  it("goes from the Subjects list to a subject and then to one of its sets", async () => {
    const user = await render("/admin/content");
    await user.click(
      await screen.findByRole("link", { name: javascript.name }),
    );
    expect(await heading(javascript.name)).toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: scope.name }));
    expect(await heading(scope.name)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: `Back to ${javascript.name}` }),
    ).toHaveAttribute("href", "/admin/content/javascript");
  });

  it("opens the New Set page and the Edit Subject page from the header", async () => {
    const user = await render("/admin/content/javascript");
    await user.click(await screen.findByRole("link", { name: "Add set" }));
    expect(await heading("New Set")).toBeInTheDocument();

    await user.click(
      screen.getByRole("link", { name: `Back to ${javascript.name}` }),
    );
    await user.click(await screen.findByRole("link", { name: "Edit subject" }));
    expect(await heading(`Edit ${javascript.name}`)).toBeInTheDocument();
  });
});

describe("Set page", () => {
  it("shows the set's header, its cards in order with answers, and the count out of 30", async () => {
    await render(`/admin/content/javascript/${scope.id}`);
    expect(await heading(scope.name)).toBeInTheDocument();
    expect(within(pageHeader()).getByText("Published")).toBeInTheDocument();
    expect(pageHeader()).toHaveTextContent(scope.description);
    expect(screen.getByRole("link", { name: "Add card" })).toHaveAttribute(
      "href",
      `/admin/content/javascript/${scope.id}/cards/new`,
    );
    expect(screen.getByRole("link", { name: "Edit set" })).toHaveAttribute(
      "href",
      `/admin/content/javascript/${scope.id}/edit`,
    );
    expect(
      screen.getByRole("heading", { level: 2, name: "Cards" }),
    ).toBeInTheDocument();
    expect(screen.getByText(`${scope.cards.length} of 30`)).toBeInTheDocument();

    const items = cardItems();
    expect(items).toHaveLength(scope.cards.length);
    scope.cards.forEach((card, i) => {
      expect(within(items[i]).getByText(String(i + 1))).toBeInTheDocument();
      expect(items[i]).toHaveTextContent(card.question);
      expect(items[i]).toHaveTextContent(card.answer);
      expect(editIn(items[i])).toHaveAttribute(
        "href",
        `/admin/content/javascript/${scope.id}/cards/${card.id}/edit`,
      );
      expect(deleteIn(items[i])).toBeInTheDocument();
    });

    // A lone button at the bottom, with no "Delete Set" section.
    expect(
      screen.getByRole("button", { name: "Delete this set" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Delete Set" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Delete Set" }),
    ).not.toBeInTheDocument();
  });

  it("names each card's Edit and Delete by its number, counting across pages", async () => {
    await fillSet("javascript", scope.id, 15);
    const user = await render(`/admin/content/javascript/${scope.id}`);
    await heading(scope.name);
    cardItems().forEach((item, i) => {
      expect(editIn(item)).toHaveAccessibleName(`Edit card ${i + 1}`);
      expect(deleteIn(item)).toHaveAccessibleName(`Delete card ${i + 1}`);
    });

    await user.click(
      within(pages("Cards pages")).getByRole("button", { name: "Page 2" }),
    );
    await screen.findByText("Showing 11 – 15");
    expect(editIn(cardItems()[0])).toHaveAccessibleName("Edit card 11");
    expect(deleteIn(cardItems()[4])).toHaveAccessibleName("Delete card 15");
  });

  it("turns Add Card into a disabled button that says the set is full at 30 cards", async () => {
    await fillSet("javascript", scope.id, 30);
    await render(`/admin/content/javascript/${scope.id}`);
    await heading(scope.name);

    expect(screen.getByText("30 of 30")).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /Add card/i }),
    ).not.toBeInTheDocument();
    const add = screen.getByRole("button", { name: /^Add card/ });
    expect(add).toHaveAttribute("aria-disabled", "true");
    expect(add).toHaveAccessibleName(/this set is full/i);
    expect(add).toHaveAccessibleName(/30 cards/);
  });

  it("keeps a space between Add Card and why the set is full in its name", async () => {
    await fillSet("javascript", scope.id, 30);
    await render(`/admin/content/javascript/${scope.id}`);
    await heading(scope.name);
    expect(
      screen.getByRole("button", { name: /^Add card/ }),
    ).toHaveAccessibleName(
      "Add card (this set is full: a set holds at most 30 cards)",
    );
  });

  it("keeps Add Card a link at 29 cards", async () => {
    await fillSet("javascript", scope.id, 29);
    await render(`/admin/content/javascript/${scope.id}`);
    await heading(scope.name);
    expect(screen.getByRole("link", { name: "Add card" })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /^Add card/ }),
    ).not.toBeInTheDocument();
  });

  it("says so when the set has no cards", async () => {
    const set = await contentApi.createSet("javascript", {
      name: "Generators",
      description: "Yield.",
    });
    await render(`/admin/content/javascript/${set.slug}`);
    await heading("Generators");
    expect(screen.getByText("0 of 30")).toBeInTheDocument();
    expect(
      screen.getByText("This set has no cards yet. Add one to get started."),
    ).toBeInTheDocument();
  });
});

describe("not found", () => {
  it("shows Not Found with a link back to Subjects for an unknown subject, inside the admin layout", async () => {
    const user = await render("/admin/content/nope");
    expect(await heading("Not Found")).toBeInTheDocument();
    expect(screen.getByText("This subject doesn't exist.")).toBeInTheDocument();
    expect(
      screen.getByRole("navigation", { name: "Main" }),
    ).toBeInTheDocument();

    const back = screen.getByRole("link", { name: "Back to Subjects" });
    expect(back).toHaveAttribute("href", "/admin/content");
    await user.click(back);
    expect(await heading("Subjects")).toBeInTheDocument();
  });

  it.each([
    ["a set", "/admin/content/nope/js-scope"],
    ["the New Set page", "/admin/content/nope/new"],
    ["the Edit Subject page", "/admin/content/nope/edit"],
    ["a set's edit page", "/admin/content/nope/js-scope/edit"],
    ["the New Card page", "/admin/content/nope/js-scope/cards/new"],
    ["a card's edit page", "/admin/content/nope/js-scope/cards/x/edit"],
  ])(
    "shows the unknown-subject 404 for %s of an unknown subject",
    async (_, route) => {
      await render(route);
      expect(await heading("Not Found")).toBeInTheDocument();
      expect(
        screen.getByText("This subject doesn't exist."),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("link", { name: "Back to Subjects" }),
      ).toHaveAttribute("href", "/admin/content");
    },
  );

  it("doesn't treat 'edit' as a subject id", async () => {
    await render("/admin/content/edit");
    expect(await heading("Not Found")).toBeInTheDocument();
    expect(screen.getByText("This subject doesn't exist.")).toBeInTheDocument();
  });

  it("shows Not Found with a link back to the subject for an unknown set", async () => {
    const user = await render("/admin/content/javascript/nope");
    expect(await heading("Not Found")).toBeInTheDocument();
    expect(
      screen.getByText(`This set doesn't exist in ${javascript.name}.`),
    ).toBeInTheDocument();

    const back = screen.getByRole("link", {
      name: `Back to ${javascript.name}`,
    });
    expect(back).toHaveAttribute("href", "/admin/content/javascript");
    await user.click(back);
    expect(await heading(javascript.name)).toBeInTheDocument();
  });

  it.each([
    ["its edit page", "/admin/content/javascript/nope/edit"],
    ["its New Card page", "/admin/content/javascript/nope/cards/new"],
    ["a set from another subject", "/admin/content/javascript/react-hooks"],
  ])("shows the unknown-set 404 for %s", async (_, route) => {
    await render(route);
    expect(await heading("Not Found")).toBeInTheDocument();
    expect(
      screen.getByText(`This set doesn't exist in ${javascript.name}.`),
    ).toBeInTheDocument();
  });

  it("shows Not Found with a link back to the set for an unknown card", async () => {
    const user = await render(
      `/admin/content/javascript/${scope.id}/cards/nope/edit`,
    );
    expect(await heading("Not Found")).toBeInTheDocument();
    expect(
      screen.getByText(`This card doesn't exist in ${scope.name}.`),
    ).toBeInTheDocument();

    const back = screen.getByRole("link", { name: `Back to ${scope.name}` });
    expect(back).toHaveAttribute(
      "href",
      `/admin/content/javascript/${scope.id}`,
    );
    await user.click(back);
    expect(await heading(scope.name)).toBeInTheDocument();
  });

  it("shows Not Found for a card from another set", async () => {
    await render(
      `/admin/content/javascript/${scope.id}/cards/${closures.cards[0].id}/edit`,
    );
    expect(await heading("Not Found")).toBeInTheDocument();
    expect(
      screen.getByText(`This card doesn't exist in ${scope.name}.`),
    ).toBeInTheDocument();
  });
});

describe("deleting from a row", () => {
  it("asks first, with what goes with the subject and a warning, and deletes nothing on Cancel", async () => {
    const user = await render("/admin/content");
    await heading("Subjects");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await user.click(deleteIn(subjectRow(javascript.name)));
    const box = dialog();
    expect(box).toHaveAccessibleName(
      `Are you sure you want to delete ${javascript.name}?`,
    );
    expect(box).toHaveTextContent(
      `${javascript.name} and its ${plural(javascript.sets.length, "set")} and ${plural(cardTotal(javascript), "card")} will be deleted.`,
    );
    expect(box).toHaveAccessibleDescription(
      expect.stringContaining(
        "This is permanent. Deleted content can't be recovered.",
      ),
    );
    expect(
      within(box).getByRole("button", { name: "Delete subject" }),
    ).toBeInTheDocument();
    // Opening the dialog deletes nothing.
    expect(await subjectAt("javascript")).toBeDefined();

    await user.click(within(box).getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(await subjectAt("javascript")).toBeDefined();
    expect(rowFor("All Subjects", javascript.name)).toBeInTheDocument();
    expect(notice()).toBeEmptyDOMElement();
  });

  it("uses singular words for a subject with one set and one card", async () => {
    const subject = await contentApi.createSubject({
      name: "Go",
      description: "Small.",
    });
    const set = await contentApi.createSet(subject.id, {
      name: "Basics",
      description: "Start.",
    });
    await contentApi.createCard(subject.id, set.id, {
      question: "Q?",
      answer: "A.",
    });
    const user = await render("/admin/content");
    await heading("Subjects");
    await user.click(deleteIn(subjectRow("Go")));
    expect(dialog()).toHaveTextContent(
      "Go and its 1 set and 1 card will be deleted.",
    );
  });

  it("deletes a subject, reloads the list, says so and moves focus to the list's heading", async () => {
    const user = await render("/admin/content");
    await heading("Subjects");
    await user.click(deleteIn(subjectRow("SQL")));
    await user.click(
      within(dialog()).getByRole("button", { name: "Delete subject" }),
    );

    await waitFor(() => expect(notice()).toHaveTextContent("Deleted SQL."));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(rowNames("All Subjects")).not.toContain("SQL");
    expect(
      screen.getByText(`${SUBJECTS.length - 1} subjects`),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "All Subjects" }),
    ).toHaveFocus();
    expect(await subjectAt("sql")).toBeUndefined();
  });

  it("stays on the same page after deleting a row there", async () => {
    await growSubjectsTo(13);
    const user = await render("/admin/content");
    await heading("Subjects");
    await user.click(
      within(pages("All Subjects pages")).getByRole("button", {
        name: "Page 2",
      }),
    );
    await screen.findByText("Showing 11 – 13");
    // Name A–Z: Extra 1–9 and JavaScript fill page 1.
    expect(rowNames("All Subjects")).toEqual(["Node.js", "React.js", "SQL"]);

    await user.click(deleteIn(subjectRow("React.js")));
    await user.click(
      within(dialog()).getByRole("button", { name: "Delete subject" }),
    );
    await waitFor(() =>
      expect(notice()).toHaveTextContent("Deleted React.js."),
    );
    expect(rowNames("All Subjects")).toEqual(["Node.js", "SQL"]);
    expect(screen.getByText("Showing 11 – 12")).toBeInTheDocument();
  });

  it("shows the page before after deleting the only row on the last page", async () => {
    await growSubjectsTo(11);
    const user = await render("/admin/content");
    await heading("Subjects");
    await user.click(
      within(pages("All Subjects pages")).getByRole("button", {
        name: "Next",
      }),
    );
    await screen.findByText("Showing 11 – 11");
    expect(rowNames("All Subjects")).toEqual(["SQL"]);

    await user.click(deleteIn(subjectRow("SQL")));
    await user.click(
      within(dialog()).getByRole("button", { name: "Delete subject" }),
    );
    await waitFor(() => expect(notice()).toHaveTextContent("Deleted SQL."));
    expect(rowNames("All Subjects")).toHaveLength(10);
    expect(rowNames("All Subjects")[0]).toBe("Extra 1");
    // Ten subjects fit on one page, so the page buttons go away.
    expect(
      screen.queryByRole("navigation", { name: "All Subjects pages" }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("10 subjects")).toBeInTheDocument();
  });

  it("deletes a set from the subject page and updates the Delete Subject counts", async () => {
    const user = await render("/admin/content/javascript");
    await heading(javascript.name);
    await user.click(deleteIn(rowFor("Sets", closures.name)));
    const box = dialog();
    expect(box).toHaveAccessibleName(
      `Are you sure you want to delete ${closures.name}?`,
    );
    expect(box).toHaveTextContent(
      `${closures.name} and its ${plural(closures.cards.length, "card")} will be deleted.`,
    );
    await user.click(within(box).getByRole("button", { name: "Delete set" }));

    await waitFor(() =>
      expect(notice()).toHaveTextContent(`Deleted ${closures.name}.`),
    );
    expect(rowNames("Sets")).not.toContain(closures.name);
    expect(
      screen.getByText(plural(javascript.sets.length - 1, "set")),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "Sets" }),
    ).toHaveFocus();

    await user.click(
      screen.getByRole("button", { name: "Delete this subject" }),
    );
    await waitFor(() =>
      expect(dialog()).toHaveTextContent(
        `${javascript.name} and its ${plural(javascript.sets.length - 1, "set")} and ${plural(cardTotal(javascript) - closures.cards.length, "card")} will be deleted.`,
      ),
    );
  });

  it("deletes a card, renumbers the rest and says which card number went", async () => {
    const user = await render(`/admin/content/javascript/${scope.id}`);
    await heading(scope.name);
    await user.click(deleteIn(cardRow(2)));
    const box = dialog();
    expect(box).toHaveAccessibleName("Are you sure you want to delete card 2?");
    expect(box).toHaveTextContent(
      `The card “${scope.cards[1].question}” and its answer will be deleted.`,
    );
    await user.click(within(box).getByRole("button", { name: "Delete card" }));

    await waitFor(() => expect(notice()).toHaveTextContent("Deleted card 2."));
    const items = cardItems();
    expect(items).toHaveLength(scope.cards.length - 1);
    expect(items[1]).toHaveTextContent(scope.cards[2].question);
    expect(within(items[1]).getByText("2")).toBeInTheDocument();
    expect(
      screen.getByText(`${scope.cards.length - 1} of 30`),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "Cards" }),
    ).toHaveFocus();
  });

  it("lets a full set take cards again after one is deleted", async () => {
    await fillSet("javascript", scope.id, 30);
    const user = await render(`/admin/content/javascript/${scope.id}`);
    await heading(scope.name);
    expect(
      screen.getByRole("button", { name: /^Add card/ }),
    ).toBeInTheDocument();

    await user.click(deleteIn(cardRow(1)));
    await user.click(
      within(dialog()).getByRole("button", { name: "Delete card" }),
    );
    expect(
      await screen.findByRole("link", { name: "Add card" }),
    ).toHaveAttribute(
      "href",
      `/admin/content/javascript/${scope.id}/cards/new`,
    );
    expect(screen.getByText("29 of 30")).toBeInTheDocument();
  });

  it("shows the page before after deleting the only card on the last page", async () => {
    await fillSet("javascript", scope.id, 21);
    const user = await render(`/admin/content/javascript/${scope.id}`);
    await heading(scope.name);
    await user.click(
      within(pages("Cards pages")).getByRole("button", { name: "Page 3" }),
    );
    await screen.findByText("Showing 21 – 21");

    await user.click(deleteIn(cardRow(21)));
    await user.click(
      within(dialog()).getByRole("button", { name: "Delete card" }),
    );
    await waitFor(() => expect(notice()).toHaveTextContent("Deleted card 21."));
    expect(screen.getByText("Showing 11 – 20")).toBeInTheDocument();
    expect(
      within(pages("Cards pages")).getByRole("button", { name: "Page 2" }),
    ).toHaveAttribute("aria-current", "page");
    expect(
      within(pages("Cards pages")).queryByRole("button", { name: "Page 3" }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("20 of 30")).toBeInTheDocument();
  });

  it("shows a failed delete as an alert and keeps the dialog open", async () => {
    vi.spyOn(contentApi, "deleteSubject")
      .mockRejectedValueOnce(new ContentError("This subject no longer exists."))
      .mockRejectedValueOnce(new Error("Network down"));
    const user = await render("/admin/content");
    await heading("Subjects");
    await user.click(deleteIn(subjectRow("SQL")));

    await user.click(
      within(dialog()).getByRole("button", { name: "Delete subject" }),
    );
    expect(await within(dialog()).findByRole("alert")).toHaveTextContent(
      "This subject no longer exists.",
    );
    expect(
      within(dialog()).getByRole("button", { name: "Delete subject" }),
    ).not.toHaveAttribute("aria-disabled");

    await user.click(
      within(dialog()).getByRole("button", { name: "Delete subject" }),
    );
    await waitFor(() =>
      expect(within(dialog()).getByRole("alert")).toHaveTextContent(
        "Something went wrong. Please try again.",
      ),
    );
    expect(notice()).toBeEmptyDOMElement();
    expect(rowNames("All Subjects")).toContain("SQL");
  });

  it("clears the last error when the dialog is opened again", async () => {
    vi.spyOn(contentApi, "deleteSubject").mockRejectedValueOnce(
      new Error("Network down"),
    );
    const user = await render("/admin/content");
    await heading("Subjects");
    await user.click(deleteIn(subjectRow("SQL")));
    await user.click(
      within(dialog()).getByRole("button", { name: "Delete subject" }),
    );
    await within(dialog()).findByRole("alert");
    await user.click(within(dialog()).getByRole("button", { name: "Cancel" }));

    await user.click(deleteIn(subjectRow("SQL")));
    expect(within(dialog()).queryByRole("alert")).not.toBeInTheDocument();
  });

  it("reads Deleting… while the request runs, and ignores another click and Cancel", async () => {
    const wait = gate();
    const real = contentApi.deleteSubject;
    const spy = vi
      .spyOn(contentApi, "deleteSubject")
      .mockImplementation(async (id) => {
        await wait.promise;
        return real(id);
      });
    const user = await render("/admin/content");
    await heading("Subjects");
    await user.click(deleteIn(subjectRow("SQL")));
    await user.click(
      within(dialog()).getByRole("button", { name: "Delete subject" }),
    );

    const busy = await within(dialog()).findByRole("button", {
      name: "Deleting…",
    });
    expect(busy).toHaveAttribute("aria-disabled", "true");
    await user.click(busy);
    await user.click(within(dialog()).getByRole("button", { name: "Cancel" }));
    expect(dialog()).toBeInTheDocument();
    expect(spy).toHaveBeenCalledTimes(1);

    await act(async () => wait.release());
    await waitFor(() => expect(notice()).toHaveTextContent("Deleted SQL."));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

describe("deleting from the bottom of a page", () => {
  it("deletes the subject and goes to Subjects with a notice", async () => {
    const user = await render("/admin/content/javascript");
    await heading(javascript.name);
    await user.click(
      screen.getByRole("button", { name: "Delete this subject" }),
    );
    const box = dialog();
    expect(box).toHaveAccessibleName(
      `Are you sure you want to delete ${javascript.name}?`,
    );
    expect(box).toHaveTextContent(
      `${javascript.name} and its ${plural(javascript.sets.length, "set")} and ${plural(cardTotal(javascript), "card")} will be deleted.`,
    );
    // Cancel first: still there.
    await user.click(within(box).getByRole("button", { name: "Cancel" }));
    expect(await subjectAt("javascript")).toBeDefined();

    await user.click(
      screen.getByRole("button", { name: "Delete this subject" }),
    );
    await user.click(
      within(dialog()).getByRole("button", { name: "Delete subject" }),
    );
    expect(await heading("Subjects")).toBeInTheDocument();
    expect(url()).toBe("URL /admin/content");
    expect(notice()).toHaveTextContent(`Deleted ${javascript.name}.`);
    expect(rowNames("All Subjects")).not.toContain(javascript.name);
  });

  it("deletes the set and goes to its subject with a notice", async () => {
    const user = await render(`/admin/content/javascript/${scope.id}`);
    await heading(scope.name);
    await user.click(screen.getByRole("button", { name: "Delete this set" }));
    const box = dialog();
    expect(box).toHaveAccessibleName(
      `Are you sure you want to delete ${scope.name}?`,
    );
    expect(box).toHaveTextContent(
      `${scope.name} and its ${plural(scope.cards.length, "card")} will be deleted.`,
    );
    await user.click(within(box).getByRole("button", { name: "Delete set" }));

    expect(await heading(javascript.name)).toBeInTheDocument();
    expect(url()).toBe("URL /admin/content/javascript");
    expect(notice()).toHaveTextContent(`Deleted ${scope.name}.`);
    expect(rowNames("Sets")).not.toContain(scope.name);
  });

  it("stays on the set page with an alert when the set is already gone", async () => {
    const user = await render(`/admin/content/javascript/${scope.id}`);
    await heading(scope.name);
    await contentApi.deleteSet("javascript", scope.id);

    await user.click(screen.getByRole("button", { name: "Delete this set" }));
    await user.click(
      within(dialog()).getByRole("button", { name: "Delete set" }),
    );
    expect(await within(dialog()).findByRole("alert")).toHaveTextContent(
      "This set no longer exists.",
    );
    expect(url()).toBe(`URL /admin/content/javascript/${scope.id}`);
  });
});

describe("New Subject form", () => {
  const nameField = () => screen.getByLabelText("Name");
  const descriptionField = () => screen.getByLabelText("Description");
  const createButton = () =>
    screen.getByRole("button", { name: "Create subject" });

  async function open() {
    const user = await render("/admin/content/new");
    await heading("New Subject");
    return user;
  }

  it("is the page at /admin/content/new, not a subject called new", async () => {
    await open();
    expect(nameField()).toBeInTheDocument();
    expect(screen.queryByText("Not Found")).not.toBeInTheDocument();
  });

  it("has links back to Subjects and Cancel, no Status field and no alert", async () => {
    await open();
    expect(
      screen.getByRole("link", { name: "Back to Subjects" }),
    ).toHaveAttribute("href", "/admin/content");
    expect(screen.getByRole("link", { name: "Cancel" })).toHaveAttribute(
      "href",
      "/admin/content",
    );
    expect(
      screen.queryByRole("group", { name: "Status" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("goes back to Subjects on Cancel, creating nothing", async () => {
    const user = await open();
    await user.type(nameField(), "Go");
    await user.click(screen.getByRole("link", { name: "Cancel" }));
    expect(await heading("Subjects")).toBeInTheDocument();
    expect(await subjectAt("go")).toBeUndefined();
  });

  it("shows both errors on an empty submit and focuses Name", async () => {
    const user = await open();
    expect(nameField()).not.toHaveAttribute("aria-invalid");

    await user.click(createButton());
    expect(nameField()).toHaveAccessibleDescription(
      expect.stringContaining("Enter a name."),
    );
    expect(nameField()).toHaveAttribute("aria-invalid", "true");
    expect(descriptionField()).toHaveAccessibleDescription(
      expect.stringContaining("Enter a description."),
    );
    expect(descriptionField()).toHaveAttribute("aria-invalid", "true");
    expect(nameField()).toHaveFocus();
    expect((await contentApi.listSubjects(1)).total).toBe(SUBJECTS.length);
  });

  it("focuses Description when only it has a problem", async () => {
    const user = await open();
    await user.type(nameField(), "Go");
    await user.click(createButton());
    expect(nameField()).not.toHaveAttribute("aria-invalid");
    expect(descriptionField()).toHaveFocus();
  });

  it("keeps errors while typing and clears the fixed ones on the next submit", async () => {
    const user = await open();
    await user.click(createButton());

    await user.type(nameField(), "Go");
    expect(screen.getByText("Enter a name.")).toBeInTheDocument();
    expect(nameField()).toHaveAttribute("aria-invalid", "true");

    await user.click(createButton());
    expect(screen.queryByText("Enter a name.")).not.toBeInTheDocument();
    expect(nameField()).not.toHaveAttribute("aria-invalid");
    expect(screen.getByText("Enter a description.")).toBeInTheDocument();
    expect(descriptionField()).toHaveFocus();
  });

  it("treats a name of only spaces as empty", async () => {
    const user = await open();
    await user.type(nameField(), "    ");
    await user.type(descriptionField(), "Something.");
    await user.click(createButton());
    expect(screen.getByText("Enter a name.")).toBeInTheDocument();
    expect(nameField()).toHaveFocus();
  });

  it("shows the max-length messages for a too-long name and description", async () => {
    const user = await open();
    await user.type(nameField(), "a".repeat(61));
    await user.click(descriptionField());
    await user.paste("b".repeat(201));
    await user.click(createButton());
    expect(nameField()).toHaveAccessibleDescription(
      expect.stringContaining("Keep the name to 60 characters or fewer."),
    );
    expect(descriptionField()).toHaveAccessibleDescription(
      expect.stringContaining(
        "Keep the description to 200 characters or fewer.",
      ),
    );
    expect(nameField()).toHaveFocus();
  });

  it("shows a duplicate name under Name, focuses it and stays on the page", async () => {
    const user = await open();
    await user.type(nameField(), " javascript ");
    await user.type(descriptionField(), "Again.");
    await user.click(createButton());

    expect(
      await screen.findByText("A subject with this name already exists."),
    ).toBeInTheDocument();
    expect(nameField()).toHaveAccessibleDescription(
      expect.stringContaining("A subject with this name already exists."),
    );
    expect(nameField()).toHaveAttribute("aria-invalid", "true");
    expect(nameField()).toHaveFocus();
    expect(nameField()).toHaveValue(" javascript ");
    expect(descriptionField()).toHaveValue("Again.");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(url()).toBe("URL /admin/content/new");
  });

  it("creates the subject and opens its page as a Draft, saying it was created", async () => {
    const user = await open();
    await user.type(nameField(), "  Node.js & Express ");
    await user.type(descriptionField(), "Servers in JavaScript.");
    await user.click(createButton());

    expect(await heading("Node.js & Express")).toBeInTheDocument();
    expect(url()).toBe("URL /admin/content/node-js-express");
    expect(notice()).toHaveTextContent("Subject created.");
    expect(within(pageHeader()).getByText("Draft")).toBeInTheDocument();
    expect(pageHeader()).toHaveTextContent("Servers in JavaScript.");
    expect(screen.getByText("0 sets")).toBeInTheDocument();
    expect(
      screen.getByText("No sets yet. Add one to start writing cards."),
    ).toBeInTheDocument();
  });

  it("opens a subject named New at new-2", async () => {
    const user = await open();
    await user.type(nameField(), "New");
    await user.type(descriptionField(), "Named like the route.");
    await user.click(createButton());
    expect(await heading("New")).toBeInTheDocument();
    expect(url()).toBe("URL /admin/content/new-2");
    expect(notice()).toHaveTextContent("Subject created.");
  });

  it("lists the new subject as a Draft with no sets back on Subjects", async () => {
    const user = await open();
    await user.type(nameField(), "Go");
    await user.type(descriptionField(), "A small language.");
    await user.click(createButton());
    await heading("Go");

    await user.click(screen.getByRole("link", { name: "Back to Subjects" }));
    expect(await heading("Subjects")).toBeInTheDocument();
    expect(notice()).toBeEmptyDOMElement();
    expect(
      screen.getByText(`${SUBJECTS.length + 1} subjects`),
    ).toBeInTheDocument();
    const cells = within(rowFor("All Subjects", "Go")).getAllByRole("cell");
    expect(cells[0]).toHaveTextContent("Draft");
    expect(cells[1]).toHaveTextContent("0");
    expect(cells[2]).toHaveTextContent("0");
  });

  it("reads Creating… while saving and ignores a second submit", async () => {
    const wait = gate();
    const real = contentApi.createSubject;
    const spy = vi
      .spyOn(contentApi, "createSubject")
      .mockImplementation(async (input) => {
        await wait.promise;
        return real(input);
      });

    const user = await open();
    await user.type(nameField(), "Go");
    await user.type(descriptionField(), "A small language.");
    await user.click(createButton());

    const busy = await screen.findByRole("button", { name: "Creating…" });
    expect(busy).toHaveAttribute("aria-disabled", "true");
    await user.click(busy);
    await user.keyboard("{Enter}");
    expect(spy).toHaveBeenCalledTimes(1);

    await act(async () => wait.release());
    expect(await heading("Go")).toBeInTheDocument();
    expect(notice()).toHaveTextContent("Subject created.");
    expect((await contentApi.listSubjects(1)).total).toBe(SUBJECTS.length + 1);
  });

  it("shows an unexpected failure as an alert for the whole form", async () => {
    vi.spyOn(contentApi, "createSubject").mockRejectedValue(
      new Error("Network down"),
    );
    const user = await open();
    await user.type(nameField(), "Go");
    await user.type(descriptionField(), "A small language.");
    await user.click(createButton());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Something went wrong. Please try again.",
    );
    expect(nameField()).not.toHaveAttribute("aria-invalid");
    expect(nameField()).toHaveValue("Go");
    expect(url()).toBe("URL /admin/content/new");
  });

  it("clears the alert on the next submit", async () => {
    const real = contentApi.createSubject;
    vi.spyOn(contentApi, "createSubject")
      .mockRejectedValueOnce(new ContentError("Server said no."))
      .mockImplementationOnce((input) => real(input));
    const user = await open();
    await user.type(nameField(), "Go");
    await user.type(descriptionField(), "A small language.");
    await user.click(createButton());
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Server said no.",
    );

    await user.click(createButton());
    expect(await heading("Go")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

describe("New Set form", () => {
  const titleField = () => screen.getByLabelText("Name");
  const descriptionField = () => screen.getByLabelText("Description");
  const createButton = () => screen.getByRole("button", { name: "Create set" });

  async function open(subjectSlug = javascript.id) {
    const user = await render(`/admin/content/${subjectSlug}/new`);
    await heading("New Set");
    return user;
  }

  it("names the subject and links back to it, with Cancel going there too", async () => {
    const user = await open();
    expect(screen.getByText(javascript.name)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: `Back to ${javascript.name}` }),
    ).toHaveAttribute("href", "/admin/content/javascript");
    const cancel = screen.getByRole("link", { name: "Cancel" });
    expect(cancel).toHaveAttribute("href", "/admin/content/javascript");
    expect(
      screen.queryByRole("group", { name: "Status" }),
    ).not.toBeInTheDocument();

    await user.click(cancel);
    expect(await heading(javascript.name)).toBeInTheDocument();
  });

  it("shows both errors on an empty submit and focuses Name", async () => {
    const user = await open();
    await user.click(createButton());
    expect(titleField()).toHaveAccessibleDescription(
      expect.stringContaining("Enter a name."),
    );
    expect(titleField()).toHaveAttribute("aria-invalid", "true");
    expect(descriptionField()).toHaveAccessibleDescription(
      expect.stringContaining("Enter a description."),
    );
    expect(titleField()).toHaveFocus();
    expect((await contentApi.listSets("javascript", 1)).total).toBe(
      javascript.sets.length,
    );
  });

  it("shows the max-length message for a too-long name", async () => {
    const user = await open();
    await user.type(titleField(), "a".repeat(61));
    await user.type(descriptionField(), "Fine.");
    await user.click(createButton());
    expect(titleField()).toHaveAccessibleDescription(
      expect.stringContaining("Keep the name to 60 characters or fewer."),
    );
    expect(titleField()).toHaveFocus();
    expect(descriptionField()).not.toHaveAttribute("aria-invalid");
  });

  it("shows a duplicate name under Name, naming the subject", async () => {
    const user = await open();
    await user.type(titleField(), "CLOSURES");
    await user.type(descriptionField(), "Again.");
    await user.click(createButton());

    const message = `${javascript.name} already has a set with this name.`;
    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(titleField()).toHaveAccessibleDescription(
      expect.stringContaining(message),
    );
    expect(titleField()).toHaveAttribute("aria-invalid", "true");
    expect(titleField()).toHaveFocus();
    expect(titleField()).toHaveValue("CLOSURES");
    expect(url()).toBe("URL /admin/content/javascript/new");
  });

  it("creates the set and opens its page as a Draft, saying it was created", async () => {
    const user = await open();
    await user.type(titleField(), " Generators ");
    await user.type(descriptionField(), "Yield and iterators.");
    await user.click(createButton());

    expect(await heading("Generators")).toBeInTheDocument();
    // The URL uses the set's slug, made from the title alone.
    expect(url()).toBe("URL /admin/content/javascript/generators");
    expect(notice()).toHaveTextContent("Set created.");
    expect(within(pageHeader()).getByText("Draft")).toBeInTheDocument();
    expect(pageHeader()).toHaveTextContent("Yield and iterators.");
    expect(screen.getByText("0 of 30")).toBeInTheDocument();

    await user.click(
      screen.getByRole("link", { name: `Back to ${javascript.name}` }),
    );
    await heading(javascript.name);
    const cells = within(rowFor("Sets", "Generators")).getAllByRole("cell");
    expect(cells[0]).toHaveTextContent("Draft");
    expect(cells[1]).toHaveTextContent("0 / 30");
  });

  it("allows a name another subject already uses", async () => {
    const user = await open("react");
    await user.type(titleField(), "Closures");
    await user.type(descriptionField(), "In components.");
    await user.click(createButton());
    expect(await heading("Closures")).toBeInTheDocument();
    expect(url()).toBe("URL /admin/content/react/closures");
  });

  it("shows an alert when the subject was removed before the set was saved", async () => {
    const subject = await contentApi.createSubject({
      name: "Go",
      description: "A small language.",
    });
    const user = await open(subject.slug);
    await contentApi.deleteSubject(subject.id);

    await user.type(titleField(), "Goroutines");
    await user.type(descriptionField(), "Concurrency.");
    await user.click(createButton());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "This subject no longer exists.",
    );
    expect(titleField()).not.toHaveAttribute("aria-invalid");
    expect(url()).toBe("URL /admin/content/go/new");
  });

  it("reads Creating… while saving and ignores a second submit", async () => {
    const wait = gate();
    const real = contentApi.createSet;
    const spy = vi
      .spyOn(contentApi, "createSet")
      .mockImplementation(async (subjectId, input, createdByUser) => {
        await wait.promise;
        return real(subjectId, input, createdByUser);
      });

    const user = await open();
    await user.type(titleField(), "Generators");
    await user.type(descriptionField(), "Yield.");
    await user.click(createButton());

    const busy = await screen.findByRole("button", { name: "Creating…" });
    expect(busy).toHaveAttribute("aria-disabled", "true");
    await user.click(busy);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith(
      "javascript",
      expect.objectContaining({ name: "Generators", description: "Yield." }),
      // The logged-in admin, so it counts toward their Sets Created.
      ADMIN.id,
    );

    await act(async () => wait.release());
    expect(await heading("Generators")).toBeInTheDocument();
    expect(notice()).toHaveTextContent("Set created.");
  });
});

describe("New Card form", () => {
  const questionField = () => screen.getByLabelText("Question");
  const answerField = () => screen.getByLabelText("Answer");
  const addButton = () => screen.getByRole("button", { name: "Add card" });
  // The form's own status (beside the buttons), not the header's.
  const formStatus = () =>
    within(questionField().closest("form") as HTMLElement).getByRole("status");
  const cardCount = () => cardsIn("javascript", scope.id);

  async function open() {
    const user = await render(
      `/admin/content/javascript/${scope.id}/cards/new`,
    );
    await heading("New Card");
    return user;
  }

  it("names the set, links back to it, and has Cancel going there too", async () => {
    const user = await open();
    expect(screen.getByText(scope.name)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: `Back to ${scope.name}` }),
    ).toHaveAttribute("href", `/admin/content/javascript/${scope.id}`);
    expect(formStatus()).toBeEmptyDOMElement();

    await user.type(questionField(), "Unsaved?");
    await user.click(screen.getByRole("link", { name: "Cancel" }));
    expect(await heading(scope.name)).toBeInTheDocument();
    expect(await cardCount()).toBe(scope.cards.length);
  });

  // The paragraph under the title.
  const intro = () =>
    screen.getByText(
      (_, el) =>
        el?.tagName === "P" &&
        (el.textContent ?? "").startsWith("Adding a card to"),
    );
  // The label at the top of the form: "Card 6/30" or "Set Full (30/30)".
  const cardLabel = () =>
    screen.queryByText(
      (_, el) =>
        el?.tagName === "P" && /^(Card \d|Set Full)/.test(el.textContent ?? ""),
    );
  // What a screen reader reads (aria-hidden parts left out) and what is
  // seen (sr-only parts left out).
  const readText = (el: HTMLElement) => {
    const copy = el.cloneNode(true) as HTMLElement;
    copy.querySelectorAll("[aria-hidden='true']").forEach((n) => n.remove());
    return copy.textContent;
  };
  const seenText = (el: HTMLElement) => {
    const copy = el.cloneNode(true) as HTMLElement;
    copy.querySelectorAll(".sr-only").forEach((n) => n.remove());
    return copy.textContent;
  };
  // Adds a card, clearing the fields first so it doesn't depend on the form
  // clearing itself.
  async function addOne(user: ReturnType<typeof userEvent.setup>, q: string) {
    await user.clear(questionField());
    await user.type(questionField(), q);
    await user.clear(answerField());
    await user.type(answerField(), "A.");
    await user.click(addButton());
  }

  it("names only the set in the intro, with no count", async () => {
    await open();
    expect(intro()).toHaveTextContent(/^Adding a card to Variables & Scope\.$/);
    expect(intro()).not.toHaveTextContent("of 30");
    expect(intro()).not.toHaveTextContent("A set holds at most");
  });

  it("labels the form with the number the new card will get, Card N/30, read as Card N of 30", async () => {
    await open();
    const label = cardLabel() as HTMLElement;
    const n = scope.cards.length + 1;
    expect(seenText(label)).toBe(`Card ${n}/30`);
    expect(readText(label)).toBe(`Card ${n} of 30`);
  });

  it("puts the label inside the form, before the Question field", async () => {
    await open();
    const label = cardLabel() as HTMLElement;
    expect(questionField().closest("form")).toContainElement(label);
    expect(
      label.compareDocumentPosition(questionField()) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("counts up after each card is added, without leaving the page", async () => {
    const user = await open();
    for (const n of [1, 2]) {
      await addOne(user, `Q${n}?`);
      await waitFor(() =>
        expect(readText(cardLabel() as HTMLElement)).toBe(
          `Card ${scope.cards.length + 1 + n} of 30`,
        ),
      );
    }
    expect(url()).toBe(`URL /admin/content/javascript/${scope.id}/cards/new`);
  });

  it("clears the form after every card added, not only the first", async () => {
    const user = await open();
    for (const n of [1, 2, 3]) {
      await user.type(questionField(), `Q${n}?`);
      await user.type(answerField(), `A${n}.`);
      await user.click(addButton());
      await waitFor(async () =>
        expect(await cardCount()).toBe(scope.cards.length + n),
      );
      await waitFor(() => expect(questionField()).toHaveValue(""));
      expect(answerField()).toHaveValue("");
    }
    const cards = (await contentApi.listCards("javascript", scope.id, 1)).items;
    expect(cards.slice(-3).map((c) => c.question)).toEqual([
      "Q1?",
      "Q2?",
      "Q3?",
    ]);
  });

  it("keeps the label after a submit that fails validation", async () => {
    const user = await open();
    await user.click(addButton());
    expect(screen.getByText("Enter a question.")).toBeInTheDocument();
    expect(readText(cardLabel() as HTMLElement)).toBe(
      `Card ${scope.cards.length + 1} of 30`,
    );
  });

  it("says Card 1/30 for an empty set", async () => {
    const set = await contentApi.createSet("javascript", {
      name: "Generators",
      description: "Yield.",
    });
    await render(`/admin/content/javascript/${set.slug}/cards/new`);
    await heading("New Card");
    expect(seenText(cardLabel() as HTMLElement)).toBe("Card 1/30");
  });

  it("says Card 30/30 with 29 cards, then Set Full (30/30) after adding the 30th", async () => {
    await fillSet("javascript", scope.id, 29);
    const user = await open();
    expect(seenText(cardLabel() as HTMLElement)).toBe("Card 30/30");
    await addOne(user, "Last?");
    await waitFor(() =>
      expect(cardLabel()).toHaveTextContent(/^Set Full \(30\/30\)$/),
    );
  });

  it("says Set Full (30/30) when opened on a full set", async () => {
    await fillSet("javascript", scope.id, 30);
    await open();
    expect(cardLabel()).toHaveTextContent(/^Set Full \(30\/30\)$/);
  });

  it("shows no card label on Edit Card", async () => {
    await render(
      `/admin/content/javascript/${scope.id}/cards/${scope.cards[0].id}/edit`,
    );
    await heading("Edit Card");
    expect(cardLabel()).not.toBeInTheDocument();
  });

  it("opens from Add Card on the set page", async () => {
    const user = await render(`/admin/content/javascript/${scope.id}`);
    await user.click(await screen.findByRole("link", { name: "Add card" }));
    expect(await heading("New Card")).toBeInTheDocument();
  });

  it("shows both errors on an empty submit and focuses Question", async () => {
    const user = await open();
    await user.click(addButton());
    expect(questionField()).toHaveAccessibleDescription(
      expect.stringContaining("Enter a question."),
    );
    expect(questionField()).toHaveAttribute("aria-invalid", "true");
    expect(answerField()).toHaveAccessibleDescription(
      expect.stringContaining("Enter an answer."),
    );
    expect(answerField()).toHaveAttribute("aria-invalid", "true");
    expect(questionField()).toHaveFocus();
    expect(await cardCount()).toBe(scope.cards.length);
  });

  it("focuses Answer when only it has a problem, and keeps errors until the next submit", async () => {
    const user = await open();
    await user.click(addButton());
    await user.type(questionField(), "What is hoisting?");
    expect(screen.getByText("Enter a question.")).toBeInTheDocument();

    await user.click(addButton());
    expect(screen.queryByText("Enter a question.")).not.toBeInTheDocument();
    expect(questionField()).not.toHaveAttribute("aria-invalid");
    expect(answerField()).toHaveFocus();
  });

  it("shows the max-length messages for a too-long question and answer", async () => {
    const user = await open();
    await user.click(questionField());
    await user.paste("q".repeat(301));
    await user.click(answerField());
    await user.paste("a".repeat(1001));
    await user.click(addButton());
    expect(questionField()).toHaveAccessibleDescription(
      expect.stringContaining("Keep the question to 300 characters or fewer."),
    );
    expect(answerField()).toHaveAccessibleDescription(
      expect.stringContaining("Keep the answer to 1000 characters or fewer."),
    );
    expect(questionField()).toHaveFocus();
  });

  it("accepts a question of exactly 300 and an answer of exactly 1000 characters", async () => {
    const user = await open();
    await user.click(questionField());
    await user.paste("q".repeat(300));
    await user.click(answerField());
    await user.paste("a".repeat(1000));
    await user.click(addButton());
    expect(await screen.findByText("Card added.")).toBeInTheDocument();
  });

  it("adds the card, clears the form, says so and stays on the page", async () => {
    const user = await open();
    await user.type(questionField(), "  What is hoisting? ");
    await user.type(answerField(), "Declarations move up.");
    await user.click(addButton());

    await waitFor(() => expect(formStatus()).toHaveTextContent("Card added."));
    expect(questionField()).toHaveValue("");
    expect(answerField()).toHaveValue("");
    expect(url()).toBe(`URL /admin/content/javascript/${scope.id}/cards/new`);
    expect(await cardCount()).toBe(scope.cards.length + 1);

    await user.type(questionField(), "What is TDZ?");
    await user.type(answerField(), "The temporal dead zone.");
    await user.click(addButton());
    await waitFor(async () =>
      expect(await cardCount()).toBe(scope.cards.length + 2),
    );
    expect(formStatus()).toHaveTextContent("Card added.");

    await user.click(
      screen.getByRole("link", { name: `Back to ${scope.name}` }),
    );
    await heading(scope.name);
    const items = cardItems();
    expect(items).toHaveLength(scope.cards.length + 2);
    expect(items[items.length - 2]).toHaveTextContent("What is hoisting?");
    expect(items[items.length - 1]).toHaveTextContent("What is TDZ?");
  });

  it("hides Card added. when the next submit fails validation", async () => {
    const user = await open();
    await user.type(questionField(), "Q?");
    await user.type(answerField(), "A.");
    await user.click(addButton());
    await waitFor(() => expect(formStatus()).toHaveTextContent("Card added."));

    await user.click(addButton());
    expect(screen.getByText("Enter a question.")).toBeInTheDocument();
    expect(formStatus()).toBeEmptyDOMElement();
  });

  it("adds the last card, then disables the form so another can't be added", async () => {
    await fillSet("javascript", scope.id, MAX_CARDS_PER_SET - 1);
    const user = await open();
    await user.type(questionField(), "Last?");
    await user.type(answerField(), "Yes.");
    await user.click(addButton());
    await waitFor(() => expect(questionField()).toBeDisabled());
    expect(answerField()).toBeDisabled();
    expect(addButton()).toHaveAttribute("aria-disabled", "true");
    expect(formStatus()).toHaveTextContent("Card added.");
    expect(await cardCount()).toBe(MAX_CARDS_PER_SET);

    const spy = vi.spyOn(contentApi, "createCard");
    await user.type(questionField(), "One more?");
    expect(questionField()).toHaveValue("");
    await user.click(addButton());
    expect(spy).not.toHaveBeenCalled();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(await cardCount()).toBe(MAX_CARDS_PER_SET);
  });

  it("keeps focus on Add card after it adds the last card", async () => {
    await fillSet("javascript", scope.id, MAX_CARDS_PER_SET - 1);
    const user = await open();
    await user.type(questionField(), "Last?");
    await user.type(answerField(), "Yes.");
    await user.click(addButton());
    await waitFor(() =>
      expect(addButton()).toHaveAttribute("aria-disabled", "true"),
    );
    expect(addButton()).toHaveFocus();
  });

  it("reads Adding… while saving and ignores a second submit", async () => {
    const wait = gate();
    const real = contentApi.createCard;
    const spy = vi
      .spyOn(contentApi, "createCard")
      .mockImplementation(async (subjectId, setId, input) => {
        await wait.promise;
        return real(subjectId, setId, input);
      });
    const user = await open();
    await user.type(questionField(), "Q?");
    await user.type(answerField(), "A.");
    await user.click(addButton());

    const busy = await screen.findByRole("button", { name: "Adding…" });
    expect(busy).toHaveAttribute("aria-disabled", "true");
    await user.click(busy);
    expect(spy).toHaveBeenCalledTimes(1);

    await act(async () => wait.release());
    await waitFor(() => expect(formStatus()).toHaveTextContent("Card added."));
    expect(addButton()).not.toHaveAttribute("aria-disabled");
    expect(await cardCount()).toBe(scope.cards.length + 1);
  });

  it("shows the count in the muted color while the set has room", async () => {
    await fillSet("javascript", scope.id, MAX_CARDS_PER_SET - 1);
    await open();
    expect(cardLabel()).toHaveClass("text-muted-100");
    expect(cardLabel()).not.toHaveClass("text-green-0");
  });

  it("leaves the fields and Add card enabled while the set has room", async () => {
    await fillSet("javascript", scope.id, MAX_CARDS_PER_SET - 1);
    await open();
    expect(questionField()).toBeEnabled();
    expect(answerField()).toBeEnabled();
    expect(addButton()).not.toHaveAttribute("aria-disabled");
  });

  describe("on a full set", () => {
    async function openFull() {
      await fillSet("javascript", scope.id, MAX_CARDS_PER_SET);
      return open();
    }

    it("shows Set Full in green instead of the muted color", async () => {
      await openFull();
      expect(cardLabel()).toHaveTextContent(
        `Set Full (${MAX_CARDS_PER_SET}/${MAX_CARDS_PER_SET})`,
      );
      expect(cardLabel()).toHaveClass("text-green-0");
      expect(cardLabel()).not.toHaveClass("text-muted-100");
    });

    it("disables Question and Answer so nothing can be typed", async () => {
      const user = await openFull();
      expect(questionField()).toBeDisabled();
      expect(answerField()).toBeDisabled();
      await user.type(questionField(), "Q?");
      await user.type(answerField(), "A.");
      expect(questionField()).toHaveValue("");
      expect(answerField()).toHaveValue("");
    });

    it("marks Add card aria-disabled but keeps it focusable", async () => {
      await openFull();
      expect(addButton()).toHaveAttribute("aria-disabled", "true");
      expect(addButton()).toBeEnabled();
      addButton().focus();
      expect(addButton()).toHaveFocus();
    });

    it("adds nothing when Add card is clicked", async () => {
      const user = await openFull();
      const spy = vi.spyOn(contentApi, "createCard");
      await user.click(addButton());
      expect(spy).not.toHaveBeenCalled();
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      expect(screen.queryByText("Enter a question.")).not.toBeInTheDocument();
      expect(formStatus()).toBeEmptyDOMElement();
      expect(await cardCount()).toBe(MAX_CARDS_PER_SET);
    });

    it("adds nothing when Enter is pressed on Add card", async () => {
      const user = await openFull();
      const spy = vi.spyOn(contentApi, "createCard");
      addButton().focus();
      await user.keyboard("{Enter}");
      expect(spy).not.toHaveBeenCalled();
      expect(await cardCount()).toBe(MAX_CARDS_PER_SET);
    });

    it("still goes back to the set on Cancel", async () => {
      const user = await openFull();
      const cancel = screen.getByRole("link", { name: "Cancel" });
      expect(cancel).toHaveAttribute(
        "href",
        `/admin/content/javascript/${scope.id}`,
      );
      await user.click(cancel);
      expect(await heading(scope.name)).toBeInTheDocument();
    });
  });
});

describe("Edit Card form on a full set", () => {
  it("stays enabled, since editing doesn't add a card", async () => {
    await fillSet("javascript", scope.id, MAX_CARDS_PER_SET);
    const user = await render(
      `/admin/content/javascript/${scope.id}/cards/${scope.cards[0].id}/edit`,
    );
    await heading("Edit Card");
    const question = screen.getByLabelText("Question");
    expect(question).toBeEnabled();
    expect(screen.getByLabelText("Answer")).toBeEnabled();
    const save = screen.getByRole("button", { name: /^Save/ });
    expect(save).not.toHaveAttribute("aria-disabled");
    await user.type(question, " more");
    expect(question).toHaveValue(`${scope.cards[0].question} more`);
  });
});

describe("Edit Subject form", () => {
  const nameField = () => screen.getByLabelText("Name");
  const descriptionField = () => screen.getByLabelText("Description");
  const saveButton = () => screen.getByRole("button", { name: "Save changes" });
  const statusGroup = () => screen.getByRole("group", { name: "Status" });
  const radio = (name: string) =>
    within(statusGroup()).getByRole("radio", { name: new RegExp(`^${name}`) });

  // The h1 names the subject: "Edit JavaScript".
  async function open(subjectSlug = "javascript", name = javascript.name) {
    const user = await render(`/admin/content/${subjectSlug}/edit`);
    await heading(`Edit ${name}`);
    return user;
  }

  it("starts with the saved values and status, with links back to the subject", async () => {
    await open();
    expect(nameField()).toHaveValue(javascript.name);
    expect(descriptionField()).toHaveValue(javascript.description);
    expect(radio("Draft")).not.toBeChecked();
    expect(radio("Published")).toBeChecked();
    expect(
      screen.getByRole("link", { name: `Back to ${javascript.name}` }),
    ).toHaveAttribute("href", "/admin/content/javascript");
    expect(screen.getByRole("link", { name: "Cancel" })).toHaveAttribute(
      "href",
      "/admin/content/javascript",
    );
  });

  it("checks Draft for a draft subject", async () => {
    const subject = await contentApi.createSubject({
      name: "Go",
      description: "Small.",
    });
    await open(subject.slug, subject.name);
    expect(radio("Draft")).toBeChecked();
    expect(radio("Published")).not.toBeChecked();
  });

  // These two wait for the Status group rather than going through open(),
  // so they don't depend on the page's h1.
  it("offers exactly two statuses, Draft and Published, with no Archived", async () => {
    await render("/admin/content/javascript/edit");
    await screen.findByRole("group", { name: "Status" });
    const radios = within(statusGroup()).getAllByRole("radio");
    expect(radios).toHaveLength(2);
    expect(radios[0]).toHaveAccessibleName(expect.stringMatching(/^Draft/));
    expect(radios[1]).toHaveAccessibleName(expect.stringMatching(/^Published/));
    expect(
      within(statusGroup()).queryByRole("radio", { name: /Archived/ }),
    ).not.toBeInTheDocument();
  });

  it("unpublishes a subject by setting it back to Draft", async () => {
    const user = await render("/admin/content/javascript/edit");
    await screen.findByRole("group", { name: "Status" });
    await user.click(radio("Draft"));
    await user.click(saveButton());
    expect(await heading(javascript.name)).toBeInTheDocument();
    expect(within(pageHeader()).getByText("Draft")).toBeInTheDocument();
    expect((await subjectAt("javascript"))!.status).toBe("draft");
  });

  it("saves a rename, goes to the subject's new URL and shows the new values and status", async () => {
    const user = await open();
    await user.clear(nameField());
    await user.type(nameField(), "  Modern JS ");
    await user.clear(descriptionField());
    await user.type(descriptionField(), "The language itself.");
    await user.click(radio("Draft"));
    await user.click(saveButton());

    expect(await heading("Modern JS")).toBeInTheDocument();
    expect(url()).toBe("URL /admin/content/modern-js");
    expect(notice()).toHaveTextContent("Changes saved.");
    expect(within(pageHeader()).getByText("Draft")).toBeInTheDocument();
    expect(pageHeader()).toHaveTextContent("The language itself.");
    // The page's links use the new slug; the sets keep their slugs.
    expect(screen.getByRole("link", { name: "Edit subject" })).toHaveAttribute(
      "href",
      "/admin/content/modern-js/edit",
    );
    expect(
      within(rowFor("Sets", scope.name)).getByRole("link", {
        name: scope.name,
      }),
    ).toHaveAttribute("href", `/admin/content/modern-js/${scope.id}`);

    await user.click(screen.getByRole("link", { name: "Back to Subjects" }));
    await heading("Subjects");
    const row = rowFor("All Subjects", "Modern JS");
    expect(
      within(row).getByRole("link", { name: "Modern JS" }),
    ).toHaveAttribute("href", "/admin/content/modern-js");
    expect(within(row).getAllByRole("cell")[0]).toHaveTextContent("Draft");
  });

  it("gives the old URL the not-found page after a rename", async () => {
    const user = await open();
    await user.clear(nameField());
    await user.type(nameField(), "Modern JS");
    await user.click(saveButton());
    await heading("Modern JS");
    document.body.innerHTML = "";

    await render("/admin/content/javascript");
    expect(await heading("Not Found")).toBeInTheDocument();
    expect(screen.getByText("This subject doesn't exist.")).toBeInTheDocument();
  });

  it("keeps the URL when only the description and status change", async () => {
    const user = await open();
    await user.clear(descriptionField());
    await user.type(descriptionField(), "Still JavaScript.");
    await user.click(radio("Draft"));
    await user.click(saveButton());

    expect(await heading(javascript.name)).toBeInTheDocument();
    expect(url()).toBe("URL /admin/content/javascript");
    expect(notice()).toHaveTextContent("Changes saved.");
    expect(within(pageHeader()).getByText("Draft")).toBeInTheDocument();
  });

  it("allows changing only the case of its own name, keeping the URL", async () => {
    const user = await open();
    await user.clear(nameField());
    await user.type(nameField(), "JAVASCRIPT");
    await user.click(saveButton());
    expect(await heading("JAVASCRIPT")).toBeInTheDocument();
    expect(url()).toBe("URL /admin/content/javascript");
    expect(notice()).toHaveTextContent("Changes saved.");
  });

  it("shows a name another subject has under Name and stays on the page", async () => {
    const user = await open();
    await user.clear(nameField());
    await user.type(nameField(), "sql");
    await user.click(saveButton());

    expect(nameField()).toHaveAccessibleDescription(
      expect.stringContaining("A subject with this name already exists."),
    );
    await waitFor(() => expect(nameField()).toHaveFocus());
    expect(nameField()).toHaveAttribute("aria-invalid", "true");
    expect(url()).toBe("URL /admin/content/javascript/edit");
    expect((await subjectAt("javascript"))!.name).toBe(javascript.name);
  });

  it("checks the fields on submit like the New form", async () => {
    const user = await open();
    await user.clear(nameField());
    await user.clear(descriptionField());
    await user.click(saveButton());
    expect(screen.getByText("Enter a name.")).toBeInTheDocument();
    expect(screen.getByText("Enter a description.")).toBeInTheDocument();
    expect(nameField()).toHaveFocus();
  });

  it("shows an alert when the subject was deleted while editing", async () => {
    const user = await open();
    await contentApi.deleteSubject("javascript");
    await user.click(saveButton());
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "This subject no longer exists.",
    );
  });

  it("reads Saving… while saving and ignores a second submit", async () => {
    const wait = gate();
    const real = contentApi.updateSubject;
    const spy = vi
      .spyOn(contentApi, "updateSubject")
      .mockImplementation(async (id, update) => {
        await wait.promise;
        return real(id, update);
      });
    const user = await open();
    await user.click(radio("Draft"));
    await user.click(saveButton());

    const busy = await screen.findByRole("button", { name: "Saving…" });
    expect(busy).toHaveAttribute("aria-disabled", "true");
    await user.click(busy);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith("javascript", {
      name: javascript.name,
      description: javascript.description,
      status: "draft",
    });

    await act(async () => wait.release());
    expect(await heading(javascript.name)).toBeInTheDocument();
    expect(within(pageHeader()).getByText("Draft")).toBeInTheDocument();
  });
});

describe("Edit Set form", () => {
  const titleField = () => screen.getByLabelText("Name");
  const descriptionField = () => screen.getByLabelText("Description");
  const saveButton = () => screen.getByRole("button", { name: "Save changes" });
  const radio = (name: string) =>
    within(screen.getByRole("group", { name: "Status" })).getByRole("radio", {
      name: new RegExp(`^${name}`),
    });
  const setPath = `/admin/content/javascript/${scope.id}`;

  // The h1 names the set: "Edit Variables & Scope".
  async function open() {
    const user = await render(`${setPath}/edit`);
    await heading(`Edit ${scope.name}`);
    return user;
  }

  it("opens from Edit Set and from the set's row, prefilled", async () => {
    const user = await render(setPath);
    await user.click(await screen.findByRole("link", { name: "Edit set" }));
    expect(await heading(`Edit ${scope.name}`)).toBeInTheDocument();
    expect(titleField()).toHaveValue(scope.name);
    expect(descriptionField()).toHaveValue(scope.description);
    expect(radio("Published")).toBeChecked();
    expect(screen.getByRole("link", { name: "Cancel" })).toHaveAttribute(
      "href",
      setPath,
    );
    expect(
      screen.getByRole("link", { name: `Back to ${scope.name}` }),
    ).toHaveAttribute("href", setPath);
  });

  it("saves a rename, goes to the set's new URL and shows the new values and status", async () => {
    const user = await open();
    await user.clear(titleField());
    await user.type(titleField(), " Scope ");
    await user.clear(descriptionField());
    await user.type(descriptionField(), "Where names live.");
    await user.click(radio("Draft"));
    await user.click(saveButton());

    const newPath = "/admin/content/javascript/scope";
    expect(await heading("Scope")).toBeInTheDocument();
    expect(url()).toBe(`URL ${newPath}`);
    expect(notice()).toHaveTextContent("Changes saved.");
    expect(within(pageHeader()).getByText("Draft")).toBeInTheDocument();
    expect(pageHeader()).toHaveTextContent("Where names live.");
    expect(screen.getByRole("link", { name: "Edit set" })).toHaveAttribute(
      "href",
      `${newPath}/edit`,
    );
    expect(cardItems()).toHaveLength(scope.cards.length);

    await user.click(
      screen.getByRole("link", { name: `Back to ${javascript.name}` }),
    );
    await heading(javascript.name);
    const row = rowFor("Sets", "Scope");
    expect(within(row).getByRole("link", { name: "Scope" })).toHaveAttribute(
      "href",
      newPath,
    );
    expect(within(row).getAllByRole("cell")[0]).toHaveTextContent("Draft");
  });

  it("gives the set's old URL the not-found page after a rename", async () => {
    const user = await open();
    await user.clear(titleField());
    await user.type(titleField(), "Scope");
    await user.click(saveButton());
    await heading("Scope");
    document.body.innerHTML = "";

    await render(setPath);
    expect(await heading("Not Found")).toBeInTheDocument();
    expect(
      screen.getByText(`This set doesn't exist in ${javascript.name}.`),
    ).toBeInTheDocument();
  });

  it("shows a name another set in the subject has under Name", async () => {
    const user = await open();
    await user.clear(titleField());
    await user.type(titleField(), closures.name.toLowerCase());
    await user.click(saveButton());

    const message = `${javascript.name} already has a set with this name.`;
    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(titleField()).toHaveAccessibleDescription(
      expect.stringContaining(message),
    );
    expect(titleField()).toHaveFocus();
    expect(url()).toBe(`URL ${setPath}/edit`);
  });

  it("saves without changes, keeping its own title and URL", async () => {
    const user = await open();
    await user.click(saveButton());
    expect(await heading(scope.name)).toBeInTheDocument();
    expect(url()).toBe(`URL ${setPath}`);
    expect(notice()).toHaveTextContent("Changes saved.");
  });

  it("reads Saving… while saving", async () => {
    const wait = gate();
    const real = contentApi.updateSet;
    vi.spyOn(contentApi, "updateSet").mockImplementation(
      async (subjectId, setId, update) => {
        await wait.promise;
        return real(subjectId, setId, update);
      },
    );
    const user = await open();
    await user.click(saveButton());
    expect(
      await screen.findByRole("button", { name: "Saving…" }),
    ).toHaveAttribute("aria-disabled", "true");
    await act(async () => wait.release());
    expect(await heading(scope.name)).toBeInTheDocument();
  });
});

describe("Edit Card form", () => {
  const questionField = () => screen.getByLabelText("Question");
  const answerField = () => screen.getByLabelText("Answer");
  const saveButton = () => screen.getByRole("button", { name: "Save changes" });
  const setPath = `/admin/content/javascript/${scope.id}`;
  const card = scope.cards[1];

  it("opens from a card's Edit, prefilled, with links back to the set", async () => {
    const user = await render(setPath);
    await heading(scope.name);
    await user.click(editIn(cardRow(2)));

    expect(await heading("Edit Card")).toBeInTheDocument();
    expect(url()).toBe(`URL ${setPath}/cards/${card.id}/edit`);
    expect(questionField()).toHaveValue(card.question);
    expect(answerField()).toHaveValue(card.answer);
    expect(
      screen.getByRole("link", { name: `Back to ${scope.name}` }),
    ).toHaveAttribute("href", setPath);
    expect(screen.getByRole("link", { name: "Cancel" })).toHaveAttribute(
      "href",
      setPath,
    );
  });

  it("saves and goes to the set page, saying the card was saved", async () => {
    const user = await render(`${setPath}/cards/${card.id}/edit`);
    await heading("Edit Card");
    await user.clear(questionField());
    await user.type(questionField(), "  A clearer question? ");
    await user.clear(answerField());
    await user.type(answerField(), "A clearer answer.");
    await user.click(saveButton());

    expect(await heading(scope.name)).toBeInTheDocument();
    expect(url()).toBe(`URL ${setPath}`);
    expect(notice()).toHaveTextContent("Card saved.");
    const items = cardItems();
    expect(items).toHaveLength(scope.cards.length);
    expect(items[1]).toHaveTextContent("A clearer question?");
    expect(items[1]).toHaveTextContent("A clearer answer.");
  });

  it("returns to page 2 after saving a card opened from page 2", async () => {
    await fillSet("javascript", scope.id, 15);
    const user = await render(setPath);
    await heading(scope.name);
    await user.click(
      within(pages("Cards pages")).getByRole("button", { name: "Page 2" }),
    );
    await screen.findByText("Showing 11 – 15");

    await user.click(editIn(cardRow(12)));
    await heading("Edit Card");
    expect(questionField()).toHaveValue("Question 12?");
    await user.clear(questionField());
    await user.type(questionField(), "Question twelve?");
    await user.click(saveButton());

    expect(await heading(scope.name)).toBeInTheDocument();
    expect(notice()).toHaveTextContent("Card saved.");
    expect(await screen.findByText("Showing 11 – 15")).toBeInTheDocument();
    expect(
      within(pages("Cards pages")).getByRole("button", { name: "Page 2" }),
    ).toHaveAttribute("aria-current", "page");
    expect(cardItems()[1]).toHaveTextContent("Question twelve?");
    expect(url()).toBe(`URL ${setPath}`);
  });

  it("returns to page 1 after saving a card opened from page 1", async () => {
    await fillSet("javascript", scope.id, 15);
    const user = await render(setPath);
    await heading(scope.name);
    await user.click(editIn(cardRow(1)));
    await heading("Edit Card");
    await user.click(saveButton());

    expect(await heading(scope.name)).toBeInTheDocument();
    expect(screen.getByText("Showing 1 – 10")).toBeInTheDocument();
  });

  it("checks the fields on submit", async () => {
    const user = await render(`${setPath}/cards/${card.id}/edit`);
    await heading("Edit Card");
    await user.clear(questionField());
    await user.clear(answerField());
    await user.click(saveButton());
    expect(screen.getByText("Enter a question.")).toBeInTheDocument();
    expect(screen.getByText("Enter an answer.")).toBeInTheDocument();
    expect(questionField()).toHaveFocus();
    expect(url()).toBe(`URL ${setPath}/cards/${card.id}/edit`);
  });

  it("shows an alert when the card was deleted while editing", async () => {
    const user = await render(`${setPath}/cards/${card.id}/edit`);
    await heading("Edit Card");
    await contentApi.deleteCard("javascript", scope.id, card.id);
    await user.click(saveButton());
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "This card no longer exists.",
    );
  });

  it("reads Saving… while saving and ignores a second submit", async () => {
    const wait = gate();
    const real = contentApi.updateCard;
    const spy = vi
      .spyOn(contentApi, "updateCard")
      .mockImplementation(async (subjectId, setId, cardId, input) => {
        await wait.promise;
        return real(subjectId, setId, cardId, input);
      });
    const user = await render(`${setPath}/cards/${card.id}/edit`);
    await heading("Edit Card");
    await user.click(saveButton());

    const busy = await screen.findByRole("button", { name: "Saving…" });
    expect(busy).toHaveAttribute("aria-disabled", "true");
    await user.click(busy);
    expect(spy).toHaveBeenCalledTimes(1);

    await act(async () => wait.release());
    expect(await heading(scope.name)).toBeInTheDocument();
  });
});

describe("URLs from slugs", () => {
  // New content gets counter ids ("subject-1", "set-2", "card-3") that
  // differ from its slugs, so these show which one each URL uses.
  async function goWithBasics() {
    const subject = await contentApi.createSubject({
      name: "Go",
      description: "A small language.",
    });
    const set = await contentApi.createSet(subject.id, {
      name: "Basics",
      description: "Start here.",
    });
    const card = await contentApi.createCard(subject.id, set.id, {
      question: "What is a goroutine?",
      answer: "A light thread.",
    });
    return { subject, set, card };
  }

  const saveButton = () => screen.getByRole("button", { name: "Save changes" });

  it("links a new subject by its slug on the Subjects page and its own page", async () => {
    const { subject } = await goWithBasics();
    expect(subject).toMatchObject({ id: "subject-1", slug: "go" });

    const user = await render("/admin/content");
    await heading("Subjects");
    const row = subjectRow("Go");
    expect(within(row).getByRole("link", { name: "Go" })).toHaveAttribute(
      "href",
      "/admin/content/go",
    );
    expect(editIn(row)).toHaveAttribute("href", "/admin/content/go/edit");

    await user.click(within(row).getByRole("link", { name: "Go" }));
    expect(await heading("Go")).toBeInTheDocument();
    expect(url()).toBe("URL /admin/content/go");
    expect(screen.getByRole("link", { name: "Add set" })).toHaveAttribute(
      "href",
      "/admin/content/go/new",
    );
    expect(screen.getByRole("link", { name: "Edit subject" })).toHaveAttribute(
      "href",
      "/admin/content/go/edit",
    );
  });

  it("links a new set by its slug, and its cards by card id", async () => {
    const { card } = await goWithBasics();
    expect(card.id).toBe("card-3");

    const user = await render("/admin/content/go");
    await heading("Go");
    const row = rowFor("Sets", "Basics");
    expect(within(row).getByRole("link", { name: "Basics" })).toHaveAttribute(
      "href",
      "/admin/content/go/basics",
    );
    expect(editIn(row)).toHaveAttribute(
      "href",
      "/admin/content/go/basics/edit",
    );

    await user.click(within(row).getByRole("link", { name: "Basics" }));
    expect(await heading("Basics")).toBeInTheDocument();
    expect(url()).toBe("URL /admin/content/go/basics");
    expect(screen.getByRole("link", { name: "Back to Go" })).toHaveAttribute(
      "href",
      "/admin/content/go",
    );
    expect(screen.getByRole("link", { name: "Add card" })).toHaveAttribute(
      "href",
      "/admin/content/go/basics/cards/new",
    );
    expect(screen.getByRole("link", { name: "Edit set" })).toHaveAttribute(
      "href",
      "/admin/content/go/basics/edit",
    );
    expect(editIn(cardRow(1))).toHaveAttribute(
      "href",
      "/admin/content/go/basics/cards/card-3/edit",
    );

    await user.click(editIn(cardRow(1)));
    expect(await heading("Edit Card")).toBeInTheDocument();
    expect(screen.getByLabelText("Question")).toHaveValue(
      "What is a goroutine?",
    );
  });

  it("gives Not Found for a subject's id in the URL", async () => {
    await goWithBasics();
    await render("/admin/content/subject-1");
    expect(await heading("Not Found")).toBeInTheDocument();
    expect(screen.getByText("This subject doesn't exist.")).toBeInTheDocument();
  });

  it("gives Not Found for a set's id in the URL, linking back to the subject's slug", async () => {
    await goWithBasics();
    await render("/admin/content/go/set-2");
    expect(await heading("Not Found")).toBeInTheDocument();
    expect(
      screen.getByText("This set doesn't exist in Go."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to Go" })).toHaveAttribute(
      "href",
      "/admin/content/go",
    );
  });

  it("links an unknown card's 404 back to the set's slug", async () => {
    await goWithBasics();
    await render("/admin/content/go/basics/cards/nope/edit");
    expect(await heading("Not Found")).toBeInTheDocument();
    expect(
      screen.getByText("This card doesn't exist in Basics."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Back to Basics" }),
    ).toHaveAttribute("href", "/admin/content/go/basics");
  });

  it("opens the right set when two subjects each have a set with the slug basics", async () => {
    await contentApi.createSet("javascript", {
      name: "Basics",
      description: "JavaScript basics.",
    });
    await contentApi.createSet("sql", {
      name: "Basics",
      description: "SQL basics.",
    });

    await render("/admin/content/javascript/basics");
    expect(await heading("Basics")).toBeInTheDocument();
    expect(pageHeader()).toHaveTextContent("JavaScript basics.");
    document.body.innerHTML = "";

    await render("/admin/content/sql/basics");
    expect(await heading("Basics")).toBeInTheDocument();
    expect(pageHeader()).toHaveTextContent("SQL basics.");
  });

  it("opens a subject named Edit at edit-2", async () => {
    const user = await render("/admin/content/new");
    await heading("New Subject");
    await user.type(screen.getByLabelText("Name"), "Edit");
    await user.type(screen.getByLabelText("Description"), "Named like a page.");
    await user.click(screen.getByRole("button", { name: "Create subject" }));
    expect(await heading("Edit")).toBeInTheDocument();
    expect(url()).toBe("URL /admin/content/edit-2");
  });

  it("opens a set titled New at new-2, and its edit page works", async () => {
    const user = await render("/admin/content/javascript/new");
    await heading("New Set");
    await user.type(screen.getByLabelText("Name"), "New");
    await user.type(screen.getByLabelText("Description"), "Named like a page.");
    await user.click(screen.getByRole("button", { name: "Create set" }));
    expect(await heading("New")).toBeInTheDocument();
    expect(url()).toBe("URL /admin/content/javascript/new-2");

    await user.click(screen.getByRole("link", { name: "Edit set" }));
    expect(await heading("Edit New")).toBeInTheDocument();
    expect(url()).toBe("URL /admin/content/javascript/new-2/edit");
    expect(screen.getByLabelText("Name")).toHaveValue("New");
  });

  it("keeps a seeded subject's URL after a case-only rename", async () => {
    const user = await render("/admin/content/react/edit");
    await heading("Edit React.js");
    await user.clear(screen.getByLabelText("Name"));
    await user.type(screen.getByLabelText("Name"), "REACT.JS");
    await user.click(saveButton());

    expect(await heading("REACT.JS")).toBeInTheDocument();
    expect(url()).toBe("URL /admin/content/react");
    expect(notice()).toHaveTextContent("Changes saved.");
  });

  it("keeps a seeded set's URL after a case-only rename", async () => {
    const user = await render(`/admin/content/javascript/${scope.id}/edit`);
    await heading(`Edit ${scope.name}`);
    await user.clear(screen.getByLabelText("Name"));
    await user.type(screen.getByLabelText("Name"), "VARIABLES & SCOPE");
    await user.click(saveButton());

    expect(await heading("VARIABLES & SCOPE")).toBeInTheDocument();
    expect(url()).toBe("URL /admin/content/javascript/js-scope");
    expect(notice()).toHaveTextContent("Changes saved.");
  });

  it("saves a new subject by id, then moves it to its new slug, with its sets under it", async () => {
    await goWithBasics();
    const spy = vi.spyOn(contentApi, "updateSubject");
    const user = await render("/admin/content/go/edit");
    await heading("Edit Go");
    await user.clear(screen.getByLabelText("Name"));
    await user.type(screen.getByLabelText("Name"), "Golang");
    await user.click(saveButton());

    expect(await heading("Golang")).toBeInTheDocument();
    expect(url()).toBe("URL /admin/content/golang");
    expect(spy).toHaveBeenCalledWith(
      "subject-1",
      expect.objectContaining({ name: "Golang" }),
    );
    expect(
      within(rowFor("Sets", "Basics")).getByRole("link", { name: "Basics" }),
    ).toHaveAttribute("href", "/admin/content/golang/basics");

    await user.click(screen.getByRole("link", { name: "Basics" }));
    expect(await heading("Basics")).toBeInTheDocument();
    expect(url()).toBe("URL /admin/content/golang/basics");
    document.body.innerHTML = "";

    await render("/admin/content/go");
    expect(await heading("Not Found")).toBeInTheDocument();
  });

  it("saves a new set by id, then moves it to its new slug", async () => {
    await goWithBasics();
    const spy = vi.spyOn(contentApi, "updateSet");
    const user = await render("/admin/content/go/basics/edit");
    await heading("Edit Basics");
    await user.clear(screen.getByLabelText("Name"));
    await user.type(screen.getByLabelText("Name"), "Fundamentals");
    await user.click(saveButton());

    expect(await heading("Fundamentals")).toBeInTheDocument();
    expect(url()).toBe("URL /admin/content/go/fundamentals");
    expect(spy).toHaveBeenCalledWith(
      "subject-1",
      "set-2",
      expect.objectContaining({ name: "Fundamentals" }),
    );
    expect(cardItems()).toHaveLength(1);
  });

  it("returns to the set's slug URL after saving a card in a renamed set", async () => {
    await contentApi.updateSubject("javascript", {
      name: "Modern JS",
      description: javascript.description,
      status: "published",
    });
    await contentApi.updateSet("javascript", scope.id, {
      name: "Scope",
      description: scope.description,
      status: "published",
    });
    const card = scope.cards[0];
    const user = await render(
      `/admin/content/modern-js/scope/cards/${card.id}/edit`,
    );
    await heading("Edit Card");
    await user.click(saveButton());

    expect(await heading("Scope")).toBeInTheDocument();
    expect(url()).toBe("URL /admin/content/modern-js/scope");
    expect(notice()).toHaveTextContent("Card saved.");
  });

  it("goes to the subject's slug URL after deleting a set from the set page", async () => {
    await goWithBasics();
    const user = await render("/admin/content/go/basics");
    await heading("Basics");
    await user.click(screen.getByRole("button", { name: "Delete this set" }));
    await user.click(
      within(dialog()).getByRole("button", { name: "Delete set" }),
    );

    expect(await heading("Go")).toBeInTheDocument();
    expect(url()).toBe("URL /admin/content/go");
    expect(notice()).toHaveTextContent("Deleted Basics.");
    expect(screen.getByText("0 sets")).toBeInTheDocument();
  });
});

describe("header notices fading out", () => {
  // Only setTimeout is faked: the notice's 3 s and the mock API's 0 ms
  // delay. Waiting for the API (loaders, deletes) runs the timers that are
  // due now without moving the clock, so the clock only moves when a test
  // says so. waitFor/findBy aren't used here: their own timeout is a
  // setTimeout too.
  afterEach(() => {
    vi.useRealTimers();
  });

  async function settle() {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
  }

  // Runs due timers until `check` stops throwing.
  async function until(check: () => void) {
    let last: unknown;
    for (let i = 0; i < 50; i++) {
      try {
        check();
        return;
      } catch (err) {
        last = err;
        await settle();
      }
    }
    throw last;
  }

  async function advance(ms: number) {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(ms);
    });
  }

  // Like render(), with fake timers from before the first page loads.
  async function renderFaked(route: InitialEntry) {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    let done = false;
    const rendering = renderRoutes(routes, { route, user: ADMIN }).then(() => {
      done = true;
    });
    for (let i = 0; i < 50 && !done; i++) await settle();
    await rendering;
    // No delay between keystrokes and clicks: userEvent's own waits are
    // setTimeouts too, and would wait on the fake clock.
    return userEvent.setup({ delay: null });
  }

  // Runs a userEvent action. Testing Library ends each one by waiting on a
  // 0 ms setTimeout (it only advances Jest's fake timers, not Vitest's),
  // so due timers are run until the action is done. The clock doesn't move.
  async function run(action: () => Promise<unknown>) {
    let done = false;
    const running = action().finally(() => {
      done = true;
    });
    for (let i = 0; i < 50 && !done; i++) {
      await vi.advanceTimersByTimeAsync(0);
    }
    await running;
  }

  type User = ReturnType<typeof userEvent.setup>;
  const click = (user: User, el: HTMLElement) => run(() => user.click(el));
  const type = (user: User, el: HTMLElement, text: string) =>
    run(() => user.type(el, text));

  // The notice's visible text (the inner span with the check icon).
  const noticeText = (message: string) => within(notice()).getByText(message);

  async function deleteSubjectRow(user: User, name: string) {
    await click(user, deleteIn(subjectRow(name)));
    await click(
      user,
      within(dialog()).getByRole("button", { name: "Delete subject" }),
    );
    await until(() => expect(notice()).toHaveTextContent(`Deleted ${name}.`));
  }

  async function deleteCard(user: User, n: number) {
    await click(user, deleteIn(cardRow(n)));
    await click(
      user,
      within(dialog()).getByRole("button", { name: "Delete card" }),
    );
  }

  it("shows the notice the page before sent at once and clears it after 3 seconds", async () => {
    await renderFaked({
      pathname: "/admin/content/javascript",
      state: { notice: "Subject created." },
    });
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      javascript.name,
    );
    const region = notice();
    expect(region).toHaveTextContent("Subject created.");

    await advance(2999);
    expect(notice()).toHaveTextContent("Subject created.");
    await advance(1);
    expect(notice()).toBeEmptyDOMElement();
    // The same live region stays, empty, for the next notice.
    expect(notice()).toBe(region);
  });

  it("gives a fading notice the animate-fade-out-late class", async () => {
    await renderFaked({
      pathname: `/admin/content/javascript/${scope.id}`,
      state: { notice: "Card saved." },
    });
    expect(noticeText("Card saved.")).toHaveClass("animate-fade-out-late");
  });

  it("clears a row delete's notice 3 seconds after it appears and announces the next one in the same region", async () => {
    const user = await renderFaked("/admin/content");
    const region = notice();
    await deleteSubjectRow(user, "SQL");
    expect(noticeText("Deleted SQL.")).toHaveClass("animate-fade-out-late");

    await advance(2999);
    expect(notice()).toHaveTextContent("Deleted SQL.");
    await advance(1);
    expect(notice()).toBeEmptyDOMElement();
    expect(notice()).toBe(region);

    await deleteSubjectRow(user, SUBJECTS[1].name);
    expect(notice()).toBe(region);
    expect(notice()).toHaveTextContent(`Deleted ${SUBJECTS[1].name}.`);
  });

  it("restarts the 3 seconds when a second row is deleted before the first notice clears", async () => {
    const user = await renderFaked("/admin/content");
    await deleteSubjectRow(user, "SQL");
    await advance(2000);
    await deleteSubjectRow(user, SUBJECTS[1].name);

    // 4.9 s after the first notice, 2.9 s after the second.
    await advance(2900);
    expect(notice()).toHaveTextContent(`Deleted ${SUBJECTS[1].name}.`);
    await advance(100);
    expect(notice()).toBeEmptyDOMElement();
  });

  it("restarts the 3 seconds and the fade for Deleted card 3. twice in a row", async () => {
    const user = await renderFaked(`/admin/content/javascript/${scope.id}`);
    await deleteCard(user, 3);
    await until(() => expect(notice()).toHaveTextContent("Deleted card 3."));
    const firstText = noticeText("Deleted card 3.");
    await advance(2000);

    // The fourth card is now number 3.
    await until(() =>
      expect(cardRow(3)).toHaveTextContent(scope.cards[3].question),
    );
    await deleteCard(user, 3);
    await until(() =>
      expect(noticeText("Deleted card 3.")).not.toBe(firstText),
    );
    expect(noticeText("Deleted card 3.")).toHaveClass("animate-fade-out-late");

    await advance(2900);
    expect(notice()).toHaveTextContent("Deleted card 3.");
    await advance(100);
    expect(notice()).toBeEmptyDOMElement();
  });

  it("clears Card saved. 3 seconds after saving a card", async () => {
    const user = await renderFaked(
      `/admin/content/javascript/${scope.id}/cards/${scope.cards[0].id}/edit`,
    );
    await click(user, screen.getByRole("button", { name: "Save changes" }));
    await until(() =>
      expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
        scope.name,
      ),
    );
    expect(notice()).toHaveTextContent("Card saved.");

    await advance(2999);
    expect(notice()).toHaveTextContent("Card saved.");
    await advance(1);
    expect(notice()).toBeEmptyDOMElement();
  });

  describe("New Card's Card added.", () => {
    // The form's own status (beside the buttons), not the header's.
    const formStatus = () =>
      within(
        screen.getByLabelText("Question").closest("form") as HTMLElement,
      ).getByRole("status");

    async function openNewCard() {
      return renderFaked(`/admin/content/javascript/${scope.id}/cards/new`);
    }

    // Adds a card and waits until the save is done and the page has
    // reloaded (the form's label has moved on to the next card number).
    // Clears the fields first, so it doesn't depend on the form clearing
    // itself after a second add.
    let added = 0;
    async function addCard(user: User, question: string) {
      await run(() => user.clear(screen.getByLabelText("Question")));
      await type(user, screen.getByLabelText("Question"), question);
      await run(() => user.clear(screen.getByLabelText("Answer")));
      await type(user, screen.getByLabelText("Answer"), "A.");
      await click(user, screen.getByRole("button", { name: "Add card" }));
      added++;
      const next = scope.cards.length + added + 1;
      await until(() => {
        expect(
          screen.getByText(
            (_, el) =>
              el?.tagName === "P" &&
              (el.textContent ?? "").startsWith(`Card ${next}`),
          ),
        ).toBeInTheDocument();
        expect(formStatus()).toHaveTextContent("Card added.");
      });
    }

    beforeEach(() => {
      added = 0;
    });

    it("shows Card added. with the fade at once and clears it after 3 seconds, keeping the status region", async () => {
      const user = await openNewCard();
      const region = formStatus();
      await addCard(user, "Q1?");
      expect(within(formStatus()).getByText("Card added.")).toHaveClass(
        "animate-fade-out-late",
      );

      await advance(2999);
      expect(formStatus()).toHaveTextContent("Card added.");
      await advance(1);
      expect(formStatus()).toBeEmptyDOMElement();
      expect(formStatus()).toBe(region);
    });

    it("restarts the 3 seconds and the fade when another card is added before it clears", async () => {
      const user = await openNewCard();
      await addCard(user, "Q1?");
      const firstText = within(formStatus()).getByText("Card added.");
      await advance(2000);

      await addCard(user, "Q2?");
      const secondText = within(formStatus()).getByText("Card added.");
      expect(secondText).not.toBe(firstText);
      expect(secondText).toHaveClass("animate-fade-out-late");

      // 4.9 s after the first add, 2.9 s after the second.
      await advance(2900);
      expect(formStatus()).toHaveTextContent("Card added.");
      await advance(100);
      expect(formStatus()).toBeEmptyDOMElement();
    });

    it("shows Card added. again for a card added after the last one cleared", async () => {
      const user = await openNewCard();
      await addCard(user, "Q1?");
      await advance(NOTICE_MS);
      expect(formStatus()).toBeEmptyDOMElement();

      await addCard(user, "Q2?");
      expect(formStatus()).toHaveTextContent("Card added.");
      await advance(NOTICE_MS);
      expect(formStatus()).toBeEmptyDOMElement();
    });

    it("hides Card added. at once when the next submit fails validation", async () => {
      const user = await openNewCard();
      await addCard(user, "Q1?");
      await advance(1000);
      await click(user, screen.getByRole("button", { name: "Add card" }));
      await until(() =>
        expect(screen.getByText("Enter a question.")).toBeInTheDocument(),
      );
      expect(formStatus()).toBeEmptyDOMElement();
    });
  });
});

describe("content table names", () => {
  it("names the Subjects page's table All Subjects, after its heading", async () => {
    await render("/admin/content");
    await heading("Subjects");
    const table = screen.getByRole("table", { name: "All Subjects" });
    const h2 = screen.getByRole("heading", { level: 2, name: "All Subjects" });
    expect(table).toHaveAttribute("aria-labelledby", h2.id);
    expect(table).toBe(tableIn("All Subjects"));
  });

  it("names a subject page's sets table Sets", async () => {
    await render("/admin/content/javascript");
    await heading(javascript.name);
    expect(screen.getByRole("table", { name: "Sets" })).toBe(tableIn("Sets"));
  });

  it("keeps the table named on page 2", async () => {
    await growSubjectsTo(12);
    const user = await render("/admin/content");
    await heading("Subjects");
    await user.click(
      within(pages("All Subjects pages")).getByRole("button", {
        name: "Page 2",
      }),
    );
    await screen.findByText("Showing 11 – 12");
    expect(
      screen.getByRole("table", { name: "All Subjects" }),
    ).toBeInTheDocument();
  });

  it("leaves the cards list as it was, with no table and no name", async () => {
    await render(`/admin/content/javascript/${scope.id}`);
    await heading(scope.name);
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    const list = within(region("Cards")).getAllByRole("list")[0];
    expect(list.tagName).toBe("OL");
    expect(list).not.toHaveAttribute("aria-labelledby");
  });
});

describe("Browse links", () => {
  // Browse comes before Edit, and Edit before Delete, in the row.
  function expectBrowseEditDelete(row: HTMLElement, browse: HTMLElement) {
    const edit = editIn(row);
    const del = deleteIn(row);
    expect(
      browse.compareDocumentPosition(edit) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      edit.compareDocumentPosition(del) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  }

  it("gives each subject row a Browse link named after the subject, to its page, before Edit and Delete", async () => {
    await render("/admin/content");
    await heading("Subjects");
    for (const subject of SUBJECTS) {
      const row = subjectRow(subject.name);
      const browse = within(row).getByRole("link", {
        name: `Browse ${subject.name}`,
      });
      expect(browse).toHaveAttribute("href", `/admin/content/${subject.id}`);
      expect(browse).toHaveTextContent(`Browse ${subject.name}`);
      expectBrowseEditDelete(row, browse);
    }
  });

  it("opens the subject's page with its sets from Browse", async () => {
    const user = await render("/admin/content");
    await heading("Subjects");
    await user.click(
      screen.getByRole("link", { name: `Browse ${javascript.name}` }),
    );
    expect(await heading(javascript.name)).toBeInTheDocument();
    expect(url()).toBe("URL /admin/content/javascript");
    expect(rowNames("Sets")).toEqual(setTitlesAZ(javascript));
  });

  it("links a new subject's Browse by its slug, not its id", async () => {
    await contentApi.createSubject({ name: "Go", description: "Small." });
    await render("/admin/content");
    await heading("Subjects");
    expect(
      within(subjectRow("Go")).getByRole("link", { name: "Browse Go" }),
    ).toHaveAttribute("href", "/admin/content/go");
  });

  it("follows a renamed subject's new slug", async () => {
    await contentApi.updateSubject("javascript", {
      name: "Modern JS",
      description: javascript.description,
      status: "published",
    });
    await render("/admin/content");
    await heading("Subjects");
    expect(
      screen.getByRole("link", { name: "Browse Modern JS" }),
    ).toHaveAttribute("href", "/admin/content/modern-js");
  });

  it("gives each set row a Browse link named after the set, to its page, before Edit and Delete", async () => {
    await render("/admin/content/javascript");
    await heading(javascript.name);
    for (const set of javascript.sets) {
      const row = rowFor("Sets", set.name);
      const browse = within(row).getByRole("link", {
        name: `Browse ${set.name}`,
      });
      expect(browse).toHaveAttribute(
        "href",
        `/admin/content/javascript/${set.id}`,
      );
      expectBrowseEditDelete(row, browse);
    }
  });

  it("opens the set's page with its cards from Browse", async () => {
    const user = await render("/admin/content/javascript");
    await heading(javascript.name);
    await user.click(
      screen.getByRole("link", { name: `Browse ${scope.name}` }),
    );
    expect(await heading(scope.name)).toBeInTheDocument();
    expect(url()).toBe(`URL /admin/content/javascript/${scope.id}`);
    expect(cardItems()).toHaveLength(scope.cards.length);
    expect(cardItems()[0]).toHaveTextContent(scope.cards[0].question);
  });

  it("links a new set's Browse by the subject's and the set's slugs", async () => {
    const subject = await contentApi.createSubject({
      name: "Go",
      description: "Small.",
    });
    await contentApi.createSet(subject.id, {
      name: "Basics",
      description: "Start.",
    });
    const user = await render("/admin/content/go");
    await heading("Go");
    const browse = within(rowFor("Sets", "Basics")).getByRole("link", {
      name: "Browse Basics",
    });
    expect(browse).toHaveAttribute("href", "/admin/content/go/basics");
    await user.click(browse);
    expect(await heading("Basics")).toBeInTheDocument();
    expect(
      screen.getByText("This set has no cards yet. Add one to get started."),
    ).toBeInTheDocument();
  });

  it("gives card rows no Browse link", async () => {
    await render(`/admin/content/javascript/${scope.id}`);
    await heading(scope.name);
    for (const item of cardItems()) {
      expect(
        within(item).queryByRole("link", { name: /^Browse/ }),
      ).not.toBeInTheDocument();
      expect(editIn(item)).toBeInTheDocument();
    }
  });
});

// ---- Search and sort ---------------------------------------------------
// Real timers: a search runs 300 ms after typing stops, well inside
// findBy/waitFor's wait. The exact wait has its own tests in
// SearchBox.test.tsx; the matching and ordering rules in contentApi.test.ts.

type Typist = ReturnType<typeof userEvent.setup>;
const sortMenu = () => screen.getByRole("combobox", { name: "Sort by" });
const menuLabels = () =>
  within(sortMenu())
    .getAllByRole("option")
    .map((o) => o.textContent);
const selected = () =>
  (sortMenu() as HTMLSelectElement).selectedOptions[0].textContent;

describe("searching and sorting subjects", () => {
  const searchBox = () =>
    screen.getByRole("searchbox", { name: "Search subjects" });
  // The count in the panel's header ("4 subjects"). A new search or sort
  // replaces the whole panel, so the region is found again on each try
  // instead of held from before.
  const count = (text: string) =>
    waitFor(() => within(region("All Subjects")).getByText(text));

  async function searchFor(user: Typist, text: string) {
    await user.clear(searchBox());
    if (text) await user.type(searchBox(), text);
  }

  async function open() {
    const user = await render("/admin/content");
    await heading("Subjects");
    return user;
  }

  it("has an empty search box and a Sort menu above the list, starting at Name A–Z", async () => {
    await open();
    expect(searchBox()).toHaveValue("");
    expect(searchBox()).toHaveAttribute("placeholder", "Search subjects");
    // Above the panel, not inside it.
    expect(
      within(region("All Subjects")).queryByRole("searchbox"),
    ).not.toBeInTheDocument();
    expect(menuLabels()).toEqual([
      "Sort: Name A–Z",
      "Sort: Name Z–A",
      "Sort: Most sets",
      "Sort: Fewest sets",
    ]);
    expect(selected()).toBe("Sort: Name A–Z");
    expect(rowNames("All Subjects")).toEqual(subjectNamesAZ);
  });

  it("announces the subject count, so screen readers hear how many matched", async () => {
    await open();
    expect(screen.getByText(`${SUBJECTS.length} subjects`)).toHaveAttribute(
      "aria-live",
      "polite",
    );
  });

  it("shows only subjects whose name contains the text, ignoring case and spaces around it", async () => {
    const user = await open();
    await searchFor(user, "  JS ");
    expect(await count("2 subjects")).toBeInTheDocument();
    expect(rowNames("All Subjects")).toEqual(["Node.js", "React.js"]);
  });

  it("doesn't match descriptions", async () => {
    const user = await open();
    // Only in React.js's description.
    await searchFor(user, "hooks");
    expect(await count("0 subjects")).toBeInTheDocument();
  });

  it("says no subjects match the trimmed text, instead of 'No subjects yet'", async () => {
    const user = await open();
    await searchFor(user, " cobol ");
    expect(
      await screen.findByText("No subjects match “cobol”."),
    ).toBeInTheDocument();
    expect(screen.getByText("0 subjects")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(
      screen.queryByText("No subjects yet. Create one to start adding sets."),
    ).not.toBeInTheDocument();
  });

  it("asks for nothing until typing pauses, then once for the whole text", async () => {
    const spy = vi.spyOn(contentApi, "listSubjects");
    const user = await open();
    spy.mockClear();

    await user.type(searchBox(), "react");
    expect(spy).not.toHaveBeenCalled();
    expect(await count("1 subject")).toBeInTheDocument();
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith(1, {
      query: "react",
      sort: "name",
      direction: "asc",
    });
  });

  it("counts and pages the matches, starting again from page 1", async () => {
    await growSubjectsTo(SUBJECTS.length + 12);
    const user = await open();
    await user.click(
      within(pages("All Subjects pages")).getByRole("button", {
        name: "Page 2",
      }),
    );
    await screen.findByText("Showing 11 – 16");

    await searchFor(user, "extra");
    expect(await count("12 subjects")).toBeInTheDocument();
    expect(screen.getByText("Showing 1 – 10")).toBeInTheDocument();
    expect(
      within(pages("All Subjects pages")).getByRole("button", {
        name: "Page 1",
      }),
    ).toHaveAttribute("aria-current", "page");
    expect(
      within(pages("All Subjects pages")).queryByRole("button", {
        name: "Page 3",
      }),
    ).not.toBeInTheDocument();
  });

  it("keeps page 2 of a search within the search, with the search but not the page in the URL", async () => {
    await growSubjectsTo(SUBJECTS.length + 12);
    const user = await open();
    await searchFor(user, "extra");
    await count("12 subjects");
    const firstPage = rowNames("All Subjects");

    await user.click(
      within(pages("All Subjects pages")).getByRole("button", {
        name: "Next",
      }),
    );
    expect(await screen.findByText("Showing 11 – 12")).toBeInTheDocument();
    const secondPage = rowNames("All Subjects");
    expect(secondPage).toHaveLength(2);
    expect(secondPage.every((name) => name?.startsWith("Extra "))).toBe(true);
    expect(new Set([...firstPage, ...secondPage]).size).toBe(12);
    expect(screen.getByText("12 subjects")).toBeInTheDocument();
    expect(searchBox()).toHaveValue("extra");
    expect(url()).toBe("URL /admin/content?q=extra");
  });

  it("hides the page buttons when the matches fit on one page", async () => {
    await growSubjectsTo(SUBJECTS.length + 12);
    const user = await open();
    await searchFor(user, "extra 1");
    expect(await count("4 subjects")).toBeInTheDocument();
    expect(
      screen.queryByRole("navigation", { name: "All Subjects pages" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/^Showing/)).not.toBeInTheDocument();
  });

  it("reloads within the search after deleting a row", async () => {
    await growSubjectsTo(12);
    const user = await open();
    // Extra 1–8 match.
    await searchFor(user, "extra");
    await count("8 subjects");

    await user.click(deleteIn(subjectRow("Extra 3")));
    await user.click(
      within(dialog()).getByRole("button", { name: "Delete subject" }),
    );
    await waitFor(() => expect(notice()).toHaveTextContent("Deleted Extra 3."));
    expect(screen.getByText("7 subjects")).toBeInTheDocument();
    expect(rowNames("All Subjects")).toEqual([
      "Extra 1",
      "Extra 2",
      "Extra 4",
      "Extra 5",
      "Extra 6",
      "Extra 7",
      "Extra 8",
    ]);
    expect(searchBox()).toHaveValue("extra");
  });

  it("says no subjects match after deleting the only match", async () => {
    const user = await open();
    await searchFor(user, "sql");
    await count("1 subject");
    await user.click(deleteIn(subjectRow("SQL")));
    await user.click(
      within(dialog()).getByRole("button", { name: "Delete subject" }),
    );
    expect(
      await screen.findByText("No subjects match “sql”."),
    ).toBeInTheDocument();
    expect(screen.getByText("0 subjects")).toBeInTheDocument();
  });

  it("shows the full list again when the box is cleared", async () => {
    const user = await open();
    await searchFor(user, "sql");
    await count("1 subject");

    await user.clear(searchBox());
    expect(await count(`${SUBJECTS.length} subjects`)).toBeInTheDocument();
    expect(rowNames("All Subjects")).toEqual(subjectNamesAZ);
  });

  it("sorts by name Z–A and by number of sets, ties by name A–Z", async () => {
    const user = await open();
    await user.selectOptions(sortMenu(), "Sort: Name Z–A");
    await waitFor(() =>
      expect(rowNames("All Subjects")).toEqual([
        "SQL",
        "React.js",
        "Node.js",
        "JavaScript",
      ]),
    );

    // JavaScript 3 sets, React.js 2, Node.js 1, SQL 1.
    await user.selectOptions(sortMenu(), "Sort: Most sets");
    await waitFor(() =>
      expect(rowNames("All Subjects")).toEqual([
        "JavaScript",
        "React.js",
        "Node.js",
        "SQL",
      ]),
    );

    await user.selectOptions(sortMenu(), "Sort: Fewest sets");
    await waitFor(() =>
      expect(rowNames("All Subjects")).toEqual([
        "Node.js",
        "SQL",
        "React.js",
        "JavaScript",
      ]),
    );
    expect(selected()).toBe("Sort: Fewest sets");
    expect(url()).toBe("URL /admin/content?sort=sets&dir=asc");
  });

  it("dims the list with a busy state while a new sort loads, then shows it", async () => {
    const wait = gate();
    let holding = false;
    const real = contentApi.listSubjects;
    vi.spyOn(contentApi, "listSubjects").mockImplementation(
      async (page, options) => {
        if (holding) await wait.promise;
        return real(page, options);
      },
    );
    const user = await open();
    const busy = () =>
      region("All Subjects")
        .querySelector("[aria-busy]")
        ?.getAttribute("aria-busy");
    expect(busy()).toBe("false");
    holding = true;

    await user.selectOptions(sortMenu(), "Sort: Most sets");
    // The old rows stay until the new page arrives, and the URL (which the
    // menu shows) hasn't changed yet.
    await waitFor(() => expect(busy()).toBe("true"));
    expect(rowNames("All Subjects")).toEqual(subjectNamesAZ);
    expect(url()).toBe("URL /admin/content");

    await act(async () => wait.release());
    await waitFor(() => expect(rowNames("All Subjects")[0]).toBe("JavaScript"));
    expect(busy()).toBe("false");
    expect(selected()).toBe("Sort: Most sets");
  });

  it("keeps the search when the sort changes, and the sort when the search changes", async () => {
    const user = await open();
    await searchFor(user, "js");
    await count("2 subjects");

    await user.selectOptions(sortMenu(), "Sort: Name Z–A");
    await waitFor(() =>
      expect(rowNames("All Subjects")).toEqual(["React.js", "Node.js"]),
    );
    expect(searchBox()).toHaveValue("js");

    await searchFor(user, "a");
    // "a" is in JavaScript and React.js only. The count reads "2 subjects"
    // before and after, so wait on the rows.
    await waitFor(() =>
      expect(rowNames("All Subjects")).toEqual(["React.js", "JavaScript"]),
    );
    expect(selected()).toBe("Sort: Name Z–A");
  });

  it("goes to page 1 on a new sort, and keeps the sort on page 2", async () => {
    // Extra 1–8 and the 4 seeded subjects.
    await growSubjectsTo(12);
    const user = await open();
    await user.click(
      within(pages("All Subjects pages")).getByRole("button", {
        name: "Page 2",
      }),
    );
    await screen.findByText("Showing 11 – 12");

    await user.selectOptions(sortMenu(), "Sort: Name Z–A");
    expect(await screen.findByText("Showing 1 – 10")).toBeInTheDocument();
    expect(rowNames("All Subjects").slice(0, 4)).toEqual([
      "SQL",
      "React.js",
      "Node.js",
      "JavaScript",
    ]);

    await user.click(
      within(pages("All Subjects pages")).getByRole("button", {
        name: "Next",
      }),
    );
    expect(await screen.findByText("Showing 11 – 12")).toBeInTheDocument();
    expect(rowNames("All Subjects")).toEqual(["Extra 2", "Extra 1"]);
    expect(url()).toBe("URL /admin/content?dir=desc");
  });

  it("reloads in the same order after deleting a row", async () => {
    await growSubjectsTo(12);
    const user = await open();
    await user.selectOptions(sortMenu(), "Sort: Name Z–A");
    // "Showing 1 – 10" is already there before the sort loads, so wait for
    // the new order itself before paging.
    await waitFor(() => expect(rowNames("All Subjects")[0]).toBe("SQL"));
    expect(screen.getByText("Showing 1 – 10")).toBeInTheDocument();
    await user.click(
      within(pages("All Subjects pages")).getByRole("button", {
        name: "Page 2",
      }),
    );
    await waitFor(() =>
      expect(rowNames("All Subjects")).toEqual(["Extra 2", "Extra 1"]),
    );

    await user.click(deleteIn(subjectRow("Extra 2")));
    await user.click(
      within(dialog()).getByRole("button", { name: "Delete subject" }),
    );
    await waitFor(() => expect(notice()).toHaveTextContent("Deleted Extra 2."));
    expect(rowNames("All Subjects")).toEqual(["Extra 1"]);
    expect(selected()).toBe("Sort: Name Z–A");
  });

  it("keeps the search and sort in the URL, leaving out the defaults", async () => {
    const user = await open();
    await searchFor(user, "js");
    await count("2 subjects");
    expect(url()).toBe("URL /admin/content?q=js");

    await user.selectOptions(sortMenu(), "Sort: Most sets");
    await waitFor(() =>
      expect(url()).toBe("URL /admin/content?q=js&sort=sets"),
    );
    await user.selectOptions(sortMenu(), "Sort: Fewest sets");
    await waitFor(() =>
      expect(url()).toBe("URL /admin/content?q=js&sort=sets&dir=asc"),
    );
    await user.selectOptions(sortMenu(), "Sort: Name A–Z");
    await waitFor(() => expect(url()).toBe("URL /admin/content?q=js"));

    await user.clear(searchBox());
    await waitFor(() => expect(url()).toBe("URL /admin/content"));
  });

  it("loads the search and sort straight from the URL", async () => {
    await render("/admin/content?q=js&sort=sets&dir=desc");
    await heading("Subjects");
    expect(searchBox()).toHaveValue("js");
    expect(selected()).toBe("Sort: Most sets");
    expect(rowNames("All Subjects")).toEqual(["React.js", "Node.js"]);
    expect(screen.getByText("2 subjects")).toBeInTheDocument();
  });

  it("reads ?sort=sets without a direction as Most sets", async () => {
    await render("/admin/content?sort=sets");
    await heading("Subjects");
    expect(selected()).toBe("Sort: Most sets");
    expect(rowNames("All Subjects")[0]).toBe("JavaScript");
  });

  it("shows the default sort for a sort it doesn't know", async () => {
    await render("/admin/content?sort=bogus&dir=desc");
    await heading("Subjects");
    expect(selected()).toBe("Sort: Name A–Z");
    expect(rowNames("All Subjects")).toEqual(subjectNamesAZ);
  });

  it("asks the loader for the URL's search and sort", async () => {
    const spy = vi.spyOn(contentApi, "listSubjects");
    await render("/admin/content?q=%20re%20&sort=sets&dir=asc");
    await heading("Subjects");
    expect(spy).toHaveBeenCalledWith(1, {
      query: "re",
      sort: "sets",
      direction: "asc",
    });
  });

  it("replaces the history entry, so Back leaves the page instead of undoing a search", async () => {
    const user = await render("/admin/dashboard");
    await user.click(
      within(screen.getByRole("navigation", { name: "Main" })).getByRole(
        "link",
        { name: "Subjects" },
      ),
    );
    await heading("Subjects");
    await searchFor(user, "sql");
    await count("1 subject");
    await user.selectOptions(sortMenu(), "Sort: Most sets");
    await waitFor(() =>
      expect(url()).toBe("URL /admin/content?q=sql&sort=sets"),
    );

    await user.click(screen.getByRole("button", { name: "Browser back" }));
    await waitFor(() => expect(url()).toBe("URL /admin/dashboard"));
  });

  it("keeps the search and sort after opening a subject and going Back", async () => {
    const user = await open();
    await user.selectOptions(sortMenu(), "Sort: Most sets");
    await searchFor(user, "js");
    await waitFor(() =>
      expect(url()).toBe("URL /admin/content?q=js&sort=sets"),
    );
    await count("2 subjects");

    await user.click(
      within(tableIn("All Subjects")).getByRole("link", { name: "React.js" }),
    );
    await heading("React.js");
    await user.click(screen.getByRole("button", { name: "Browser back" }));
    await heading("Subjects");
    expect(url()).toBe("URL /admin/content?q=js&sort=sets");
    expect(searchBox()).toHaveValue("js");
    expect(selected()).toBe("Sort: Most sets");
    expect(rowNames("All Subjects")).toEqual(["React.js", "Node.js"]);
  });

  it("steps back past a search made after returning, because searches replace their entry", async () => {
    const user = await open();
    await user.click(
      within(tableIn("All Subjects")).getByRole("link", { name: "SQL" }),
    );
    await heading("SQL");
    await user.click(screen.getByRole("link", { name: "Back to Subjects" }));
    await heading("Subjects");
    await searchFor(user, "sql");
    await count("1 subject");

    await user.click(screen.getByRole("button", { name: "Browser back" }));
    await heading("SQL");
  });

  it("starts fresh from the Back to Subjects link", async () => {
    const user = await open();
    await user.selectOptions(sortMenu(), "Sort: Most sets");
    await searchFor(user, "sql");
    await count("1 subject");

    await user.click(
      within(tableIn("All Subjects")).getByRole("link", { name: "SQL" }),
    );
    await heading("SQL");
    await user.click(screen.getByRole("link", { name: "Back to Subjects" }));
    await heading("Subjects");
    expect(url()).toBe("URL /admin/content");
    expect(searchBox()).toHaveValue("");
    expect(selected()).toBe("Sort: Name A–Z");
    expect(screen.getByText(`${SUBJECTS.length} subjects`)).toBeInTheDocument();
    expect(rowNames("All Subjects")).toEqual(subjectNamesAZ);
  });
});

describe("searching and sorting a subject's sets", () => {
  const searchBox = () =>
    screen.getByRole("searchbox", { name: "Search sets" });
  // Found again on each try: a new search or sort replaces the panel.
  const count = (text: string) =>
    waitFor(() => within(region("Sets")).getByText(text));

  async function open() {
    const user = await render("/admin/content/javascript");
    await heading(javascript.name);
    return user;
  }

  // The admin routes with a link to React.js above them, to move from one
  // subject straight to another while the Subject page stays mounted.
  function JumpLink() {
    return (
      <>
        <Link to="/admin/content/react">Jump to React.js</Link>
        <Outlet />
      </>
    );
  }
  const jumpRoutes: RouteObject[] = [
    { element: <JumpLink />, children: routes },
  ];

  it("has its own search box and Sort menu, starting at Name A–Z, with an announced count", async () => {
    await open();
    expect(searchBox()).toHaveValue("");
    expect(menuLabels()).toEqual([
      "Sort: Name A–Z",
      "Sort: Name Z–A",
      "Sort: Most cards",
      "Sort: Fewest cards",
    ]);
    expect(selected()).toBe("Sort: Name A–Z");
    expect(rowNames("Sets")).toEqual(setTitlesAZ(javascript));
    expect(
      screen.getByText(plural(javascript.sets.length, "set")),
    ).toHaveAttribute("aria-live", "polite");
  });

  it("gives a set's cards no search, no Sort menu and no announced count", async () => {
    await render(`/admin/content/javascript/${scope.id}`);
    await heading(scope.name);
    expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("combobox", { name: "Sort by" }),
    ).not.toBeInTheDocument();
    expect(screen.getByText(`${scope.cards.length} of 30`)).not.toHaveAttribute(
      "aria-live",
    );
  });

  it("shows only this subject's sets whose title contains the text, ignoring case and spaces around it", async () => {
    const user = await open();
    await user.type(searchBox(), "  ASYNC ");
    expect(await count("1 set")).toBeInTheDocument();
    expect(rowNames("Sets")).toEqual(["Promises & Async"]);
  });

  it("doesn't find another subject's sets, and says no sets match", async () => {
    const user = await open();
    await user.type(searchBox(), "hooks");
    expect(
      await screen.findByText("No sets match “hooks”."),
    ).toBeInTheDocument();
    expect(screen.getByText("0 sets")).toBeInTheDocument();
    expect(
      screen.queryByText("No sets yet. Add one to start writing cards."),
    ).not.toBeInTheDocument();
  });

  it("asks only for this subject's sets, with the search and the sort", async () => {
    const spy = vi.spyOn(contentApi, "listSets");
    const user = await open();
    spy.mockClear();
    await user.type(searchBox(), "clos");
    await count("1 set");
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith("javascript", 1, {
      query: "clos",
      sort: "name",
      direction: "asc",
    });
  });

  it("sorts by name Z–A and by number of cards, ties by name A–Z", async () => {
    const user = await open();
    await user.selectOptions(sortMenu(), "Sort: Name Z–A");
    await waitFor(() =>
      expect(rowNames("Sets")).toEqual([
        "Variables & Scope",
        "Promises & Async",
        "Closures",
      ]),
    );
    // Variables & Scope 5 cards, Promises & Async 5, Closures 4.
    await user.selectOptions(sortMenu(), "Sort: Most cards");
    await waitFor(() =>
      expect(rowNames("Sets")).toEqual([
        "Promises & Async",
        "Variables & Scope",
        "Closures",
      ]),
    );
    await user.selectOptions(sortMenu(), "Sort: Fewest cards");
    await waitFor(() =>
      expect(rowNames("Sets")).toEqual([
        "Closures",
        "Promises & Async",
        "Variables & Scope",
      ]),
    );
    expect(url()).toBe("URL /admin/content/javascript?sort=cards&dir=asc");
  });

  it("keeps the search when the sort changes", async () => {
    const user = await open();
    await user.type(searchBox(), "&");
    await count("2 sets");
    await user.selectOptions(sortMenu(), "Sort: Name Z–A");
    await waitFor(() =>
      expect(rowNames("Sets")).toEqual([
        "Variables & Scope",
        "Promises & Async",
      ]),
    );
    expect(screen.getByText("2 sets")).toBeInTheDocument();
  });

  it("pages the matching sets and keeps page 2 within the search", async () => {
    for (let n = 1; n <= 9; n++) {
      await contentApi.createSet("javascript", {
        name: `Extra ${n}`,
        description: "More.",
      });
    }
    // Plus "Extra Credit" and "Extra Time": 11 matches.
    for (const title of ["Extra Credit", "Extra Time"]) {
      await contentApi.createSet("javascript", {
        name: title,
        description: "More.",
      });
    }
    const user = await open();
    await user.type(searchBox(), "extra");
    expect(await count("11 sets")).toBeInTheDocument();
    expect(screen.getByText("Showing 1 – 10")).toBeInTheDocument();

    await user.click(
      within(pages("Sets pages")).getByRole("button", { name: "Page 2" }),
    );
    expect(await screen.findByText("Showing 11 – 11")).toBeInTheDocument();
    expect(rowNames("Sets")).toEqual(["Extra Time"]);
    expect(url()).toBe("URL /admin/content/javascript?q=extra");
  });

  it("reloads within the search after deleting a set", async () => {
    const user = await open();
    await user.type(searchBox(), "&");
    await count("2 sets");
    expect(rowNames("Sets")).toEqual(["Promises & Async", "Variables & Scope"]);

    await user.click(deleteIn(rowFor("Sets", "Variables & Scope")));
    await user.click(
      within(dialog()).getByRole("button", { name: "Delete set" }),
    );
    await waitFor(() =>
      expect(notice()).toHaveTextContent("Deleted Variables & Scope."),
    );
    expect(rowNames("Sets")).toEqual(["Promises & Async"]);
    expect(screen.getByText("1 set")).toBeInTheDocument();
    expect(searchBox()).toHaveValue("&");
  });

  it("shows every set again when the box is cleared", async () => {
    const user = await open();
    await user.type(searchBox(), "clos");
    await count("1 set");
    await user.clear(searchBox());
    expect(
      await count(plural(javascript.sets.length, "set")),
    ).toBeInTheDocument();
    expect(rowNames("Sets")).toEqual(setTitlesAZ(javascript));
  });

  it("starts another subject with no search and the default sort", async () => {
    await renderRoutes(jumpRoutes, {
      route: "/admin/content/javascript",
      user: ADMIN,
    });
    const user = userEvent.setup();
    await heading(javascript.name);
    await user.selectOptions(sortMenu(), "Sort: Name Z–A");
    await user.type(searchBox(), "clos");
    await count("1 set");

    await user.click(screen.getByRole("link", { name: "Jump to React.js" }));
    await heading("React.js");
    expect(searchBox()).toHaveValue("");
    expect(selected()).toBe("Sort: Name A–Z");
    expect(screen.getByText("2 sets")).toBeInTheDocument();
    expect(rowNames("Sets")).toEqual(["Hooks", "Rendering"]);
  });

  it("keeps the search and sort in the URL, leaving out the default sort by name", async () => {
    const user = await open();
    await user.type(searchBox(), "&");
    await count("2 sets");
    expect(url()).toBe("URL /admin/content/javascript?q=%26");
    await user.selectOptions(sortMenu(), "Sort: Name Z–A");
    await waitFor(() =>
      expect(url()).toBe("URL /admin/content/javascript?q=%26&dir=desc"),
    );
    await user.selectOptions(sortMenu(), "Sort: Most cards");
    await waitFor(() =>
      expect(url()).toBe("URL /admin/content/javascript?q=%26&sort=cards"),
    );
  });

  it("loads the search and sort straight from the URL", async () => {
    await render("/admin/content/javascript?q=%26&sort=name&dir=desc");
    await heading(javascript.name);
    expect(searchBox()).toHaveValue("&");
    expect(selected()).toBe("Sort: Name Z–A");
    expect(rowNames("Sets")).toEqual(["Variables & Scope", "Promises & Async"]);
  });

  it("reads ?sort=cards without a direction as Most cards", async () => {
    await render("/admin/content/javascript?sort=cards");
    await heading(javascript.name);
    expect(selected()).toBe("Sort: Most cards");
    expect(rowNames("Sets")).toEqual([
      "Promises & Async",
      "Variables & Scope",
      "Closures",
    ]);
  });

  it("keeps the search and sort after opening a set and going Back", async () => {
    const user = await open();
    await user.selectOptions(sortMenu(), "Sort: Most cards");
    await user.type(searchBox(), "clos");
    await waitFor(() =>
      expect(url()).toBe("URL /admin/content/javascript?q=clos&sort=cards"),
    );
    await count("1 set");

    await user.click(
      within(tableIn("Sets")).getByRole("link", { name: closures.name }),
    );
    await heading(closures.name);
    await user.click(screen.getByRole("button", { name: "Browser back" }));
    await heading(javascript.name);
    expect(searchBox()).toHaveValue("clos");
    expect(selected()).toBe("Sort: Most cards");
    expect(rowNames("Sets")).toEqual([closures.name]);
  });

  it("starts fresh from the Back to subject link on a set", async () => {
    const user = await open();
    await user.type(searchBox(), "clos");
    await count("1 set");
    await user.click(
      within(tableIn("Sets")).getByRole("link", { name: closures.name }),
    );
    await heading(closures.name);
    await user.click(
      screen.getByRole("link", { name: `Back to ${javascript.name}` }),
    );
    await heading(javascript.name);
    expect(url()).toBe("URL /admin/content/javascript");
    expect(searchBox()).toHaveValue("");
    expect(selected()).toBe("Sort: Name A–Z");
    expect(rowNames("Sets")).toEqual(setTitlesAZ(javascript));
  });

  it("dims the sets with a busy state while a new search loads, then shows it", async () => {
    const wait = gate();
    let holding = false;
    const real = contentApi.listSets;
    vi.spyOn(contentApi, "listSets").mockImplementation(
      async (subjectId, page, options) => {
        if (holding) await wait.promise;
        return real(subjectId, page, options);
      },
    );
    const user = await open();
    const busy = () =>
      region("Sets").querySelector("[aria-busy]")?.getAttribute("aria-busy");
    expect(busy()).toBe("false");
    holding = true;

    await user.type(searchBox(), "clos");
    await waitFor(() => expect(busy()).toBe("true"));
    expect(rowNames("Sets")).toEqual(setTitlesAZ(javascript));

    await act(async () => wait.release());
    await waitFor(() => expect(rowNames("Sets")).toEqual([closures.name]));
    expect(busy()).toBe("false");
    expect(url()).toBe("URL /admin/content/javascript?q=clos");
  });
});

// The page buttons would fetch a page of a list that's about to be replaced,
// so they're off while a search or sort loads (but not while paging).
describe("page buttons while a search or sort loads", () => {
  const busy = (list: string) =>
    region(list).querySelector("[aria-busy]")?.getAttribute("aria-busy");
  const disabled = (nav: string, name: string) =>
    within(pages(nav))
      .getByRole("button", { name })
      .getAttribute("aria-disabled");

  // Holds every call of `target` while `hold()` is on, until `release()`.
  // Each hold() is a new gate: a released one no longer holds anything.
  function holdCalls(target: "listSubjects" | "listSets") {
    let wait = gate();
    let holding = false;
    const real = contentApi[target] as (...args: unknown[]) => Promise<unknown>;
    const spy = vi.spyOn(contentApi, target).mockImplementation((async (
      ...args: unknown[]
    ) => {
      if (holding) await wait.promise;
      return real(...args);
    }) as never);
    return {
      spy,
      hold: () => {
        wait = gate();
        holding = true;
      },
      release: async () => {
        holding = false;
        await act(async () => wait.release());
      },
    };
  }

  describe("Subjects", () => {
    // 14 subjects: two pages, and "a" matches 12 of them (Extra 1–10,
    // JavaScript, React.js), so a search still has two pages.
    async function open() {
      await growSubjectsTo(14);
      const user = await render("/admin/content");
      await heading("Subjects");
      return user;
    }
    const NAV = "All Subjects pages";

    it("turns every page button off while a sort loads, then on again", async () => {
      const user = await open();
      const held = holdCalls("listSubjects");
      held.hold();
      await user.selectOptions(sortMenu(), "Sort: Most sets");
      await waitFor(() => expect(busy("All Subjects")).toBe("true"));
      for (const name of ["Previous", "Page 1", "Page 2", "Next"]) {
        expect(disabled(NAV, name)).toBe("true");
      }
      // They really do nothing: no page of the old list is fetched.
      held.spy.mockClear();
      for (const name of ["Page 2", "Next"]) {
        await user.click(within(pages(NAV)).getByRole("button", { name }));
      }
      expect(held.spy).not.toHaveBeenCalled();

      await held.release();
      await waitFor(() => expect(busy("All Subjects")).toBe("false"));
      await waitFor(() =>
        expect(rowNames("All Subjects")[0]).toBe("JavaScript"),
      );
      expect(disabled(NAV, "Page 2")).not.toBe("true");
      expect(disabled(NAV, "Next")).toBe("false");
    });

    it("turns every page button off while a search loads", async () => {
      const user = await open();
      const held = holdCalls("listSubjects");
      held.hold();
      await user.type(
        screen.getByRole("searchbox", { name: "Search subjects" }),
        "a",
      );
      await waitFor(() => expect(busy("All Subjects")).toBe("true"));
      for (const name of ["Page 1", "Page 2", "Next"]) {
        expect(disabled(NAV, name)).toBe("true");
      }

      await held.release();
      await waitFor(() => expect(busy("All Subjects")).toBe("false"));
      expect(await screen.findByText("12 subjects")).toBeInTheDocument();
      expect(disabled(NAV, "Page 2")).not.toBe("true");
    });

    it("leaves the page buttons on while another page loads", async () => {
      const user = await open();
      const held = holdCalls("listSubjects");
      held.hold();
      await user.click(
        within(pages(NAV)).getByRole("button", { name: "Page 2" }),
      );
      await waitFor(() => expect(busy("All Subjects")).toBe("true"));
      expect(disabled(NAV, "Page 1")).not.toBe("true");
      expect(disabled(NAV, "Page 2")).not.toBe("true");
      await held.release();
      await waitFor(() => expect(busy("All Subjects")).toBe("false"));
    });
  });

  describe("a subject's Sets", () => {
    async function open() {
      for (let i = 1; i <= 9; i++) {
        await contentApi.createSet(javascript.id, {
          name: `More ${i}`,
          description: "Extra.",
        });
      }
      const user = await render("/admin/content/javascript");
      await heading(javascript.name);
      return user;
    }

    it("turns the page buttons off while a sort loads, and leaves them on while paging", async () => {
      const user = await open();
      const held = holdCalls("listSets");

      held.hold();
      await user.click(
        within(pages("Sets pages")).getByRole("button", { name: "Page 2" }),
      );
      await waitFor(() => expect(busy("Sets")).toBe("true"));
      expect(disabled("Sets pages", "Page 1")).not.toBe("true");
      await held.release();
      await waitFor(() => expect(busy("Sets")).toBe("false"));

      held.hold();
      await user.selectOptions(sortMenu(), "Sort: Most cards");
      await waitFor(() => expect(busy("Sets")).toBe("true"));
      for (const name of ["Page 1", "Page 2", "Next"]) {
        expect(disabled("Sets pages", name)).toBe("true");
      }
      await held.release();
      await waitFor(() => expect(busy("Sets")).toBe("false"));
      expect(disabled("Sets pages", "Page 2")).not.toBe("true");
    });
  });
});

// A search or sort that is picked while the other one is still loading
// adds to it instead of undoing it.
describe("a sort and a search picked one after the other, while the first loads", () => {
  // Holds every call of `target` until the test lets them go.
  function holdAll(target: "listSubjects" | "listSets") {
    const wait = gate();
    const real = contentApi[target] as (...args: unknown[]) => Promise<unknown>;
    const spy = vi.spyOn(contentApi, target).mockImplementation((async (
      ...args: unknown[]
    ) => {
      await wait.promise;
      return real(...args);
    }) as never);
    return { spy, release: () => act(async () => wait.release()) };
  }

  describe("subjects", () => {
    const searchBox = () =>
      screen.getByRole("searchbox", { name: "Search subjects" });

    async function open() {
      const user = await render("/admin/content");
      await heading("Subjects");
      return user;
    }

    it("keeps the search when a sort is picked while it loads", async () => {
      const user = await open();
      const held = holdAll("listSubjects");
      held.spy.mockClear();
      await user.type(searchBox(), "js");
      await waitFor(() =>
        expect(held.spy).toHaveBeenLastCalledWith(1, {
          query: "js",
          sort: "name",
          direction: "asc",
        }),
      );
      await user.selectOptions(sortMenu(), "Sort: Name Z–A");

      await held.release();
      await waitFor(() =>
        expect(url()).toBe("URL /admin/content?q=js&dir=desc"),
      );
      await waitFor(() =>
        expect(rowNames("All Subjects")).toEqual(["React.js", "Node.js"]),
      );
      expect(searchBox()).toHaveValue("js");
      expect(selected()).toBe("Sort: Name Z–A");
    });

    it("keeps the sort when a search is typed while it loads", async () => {
      const user = await open();
      const held = holdAll("listSubjects");
      held.spy.mockClear();
      await user.selectOptions(sortMenu(), "Sort: Name Z–A");
      await waitFor(() => expect(held.spy).toHaveBeenCalled());
      await user.type(searchBox(), "js");
      await waitFor(() =>
        expect(held.spy).toHaveBeenLastCalledWith(1, {
          query: "js",
          sort: "name",
          direction: "desc",
        }),
      );

      await held.release();
      await waitFor(() =>
        expect(url()).toBe("URL /admin/content?q=js&dir=desc"),
      );
      await waitFor(() =>
        expect(rowNames("All Subjects")).toEqual(["React.js", "Node.js"]),
      );
      expect(selected()).toBe("Sort: Name Z–A");
    });
  });

  describe("sets", () => {
    const searchBox = () =>
      screen.getByRole("searchbox", { name: "Search sets" });

    async function open() {
      const user = await render("/admin/content/javascript");
      await heading(javascript.name);
      return user;
    }

    it("keeps the search when a sort is picked while it loads", async () => {
      const user = await open();
      const held = holdAll("listSets");
      held.spy.mockClear();
      await user.type(searchBox(), "a");
      await waitFor(() => expect(held.spy).toHaveBeenCalled());
      await user.selectOptions(sortMenu(), "Sort: Name Z–A");

      await held.release();
      await waitFor(() =>
        expect(url()).toBe("URL /admin/content/javascript?q=a&dir=desc"),
      );
      await waitFor(() =>
        expect(rowNames("Sets")).toEqual([
          "Variables & Scope",
          "Promises & Async",
        ]),
      );
      expect(searchBox()).toHaveValue("a");
    });

    it("keeps the sort when a search is typed while it loads", async () => {
      const user = await open();
      const held = holdAll("listSets");
      held.spy.mockClear();
      await user.selectOptions(sortMenu(), "Sort: Name Z–A");
      await waitFor(() => expect(held.spy).toHaveBeenCalled());
      await user.type(searchBox(), "a");
      await waitFor(() =>
        expect(held.spy).toHaveBeenLastCalledWith(
          javascript.id,
          1,
          expect.objectContaining({ query: "a", direction: "desc" }),
        ),
      );

      await held.release();
      await waitFor(() =>
        expect(url()).toBe("URL /admin/content/javascript?q=a&dir=desc"),
      );
      await waitFor(() =>
        expect(rowNames("Sets")).toEqual([
          "Variables & Scope",
          "Promises & Async",
        ]),
      );
    });
  });
});

// The search box follows the URL, and the last thing typed is what the list
// ends up searching.
describe("admin list search kept in the URL", () => {
  const searchBox = () =>
    screen.getByRole("searchbox", { name: "Search subjects" });

  it("clears the box and the list when the nav link opens the plain page while it's open", async () => {
    const user = await render("/admin/content?q=js&sort=sets");
    await heading("Subjects");
    expect(searchBox()).toHaveValue("js");

    await user.click(
      within(screen.getByRole("navigation", { name: "Main" })).getByRole(
        "link",
        { name: "Subjects" },
      ),
    );
    await waitFor(() => expect(url()).toBe("URL /admin/content"));
    await waitFor(() =>
      expect(rowNames("All Subjects")).toEqual(subjectNamesAZ),
    );
    expect(searchBox()).toHaveValue("");
    expect(selected()).toBe("Sort: Name A–Z");
  });

  it("clears the box when the nav link opens the plain page while a search is still loading", async () => {
    const wait = gate();
    let holding = false;
    const real = contentApi.listSubjects;
    const spy = vi
      .spyOn(contentApi, "listSubjects")
      .mockImplementation(async (page, options) => {
        if (holding) await wait.promise;
        return real(page, options);
      });
    const user = await render("/admin/content");
    await heading("Subjects");
    holding = true;

    await user.type(searchBox(), "sql");
    await waitFor(() =>
      expect(spy).toHaveBeenLastCalledWith(
        1,
        expect.objectContaining({ query: "sql" }),
      ),
    );
    // Before it arrives, the nav link drops the search.
    await user.click(
      within(screen.getByRole("navigation", { name: "Main" })).getByRole(
        "link",
        { name: "Subjects" },
      ),
    );
    await waitFor(() =>
      expect(spy).toHaveBeenLastCalledWith(
        1,
        expect.objectContaining({ query: "" }),
      ),
    );

    holding = false;
    await act(async () => wait.release());
    await waitFor(() =>
      expect(
        region("All Subjects")
          .querySelector("[aria-busy]")
          ?.getAttribute("aria-busy"),
      ).toBe("false"),
    );
    await act(() => new Promise((r) => setTimeout(r, 400)));
    expect(url()).toBe("URL /admin/content");
    expect(rowNames("All Subjects")).toEqual(subjectNamesAZ);
    // The list is unsearched, so the box shouldn't name a search.
    expect(searchBox()).toHaveValue("");
  });

  it("searches what the box holds last, even when it's cleared while the previous search is still loading", async () => {
    const wait = gate();
    let holding = false;
    const real = contentApi.listSubjects;
    const spy = vi
      .spyOn(contentApi, "listSubjects")
      .mockImplementation(async (page, options) => {
        if (holding) await wait.promise;
        return real(page, options);
      });
    const user = await render("/admin/content");
    await heading("Subjects");
    holding = true;

    await user.type(searchBox(), "sql");
    // The search for "sql" has gone out and is waiting on the API.
    await waitFor(() =>
      expect(spy).toHaveBeenLastCalledWith(1, {
        query: "sql",
        sort: "name",
        direction: "asc",
      }),
    );
    // The user changes their mind and empties the box, then waits past the
    // search delay.
    await user.clear(searchBox());
    await act(() => new Promise((r) => setTimeout(r, 400)));

    holding = false;
    await act(async () => wait.release());
    // Let every load finish before judging the result.
    await waitFor(() =>
      expect(
        region("All Subjects")
          .querySelector("[aria-busy]")
          ?.getAttribute("aria-busy"),
      ).toBe("false"),
    );
    await act(() => new Promise((r) => setTimeout(r, 400)));
    // The box is empty, so the list should end up unsearched.
    expect(url()).toBe("URL /admin/content");
    expect(searchBox()).toHaveValue("");
    expect(rowNames("All Subjects")).toEqual(subjectNamesAZ);
  });
});
