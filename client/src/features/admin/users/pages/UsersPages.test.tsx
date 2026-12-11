import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  Outlet,
  useLocation,
  useNavigate,
  type RouteObject,
} from "react-router";
import { renderRoutes } from "../../../../test/renderWithProviders";
import type { User } from "../../../auth/AuthContext";
import AdminLayout from "../../../../components/layouts/AdminLayout";
import RouteError from "../../../../router/RouteError";
import { RequireRole } from "../../../../router/guards";
import AdminRoutes from "../../../../router/AdminRoutes";
import * as authApi from "../../../auth/mockUsersApi";
import * as contentApi from "../../../content/contentApi";
import { scoreTone } from "../../../../components/ui/scoreTone";
import { SEARCH_DELAY_MS } from "../../../../components/ui/SearchBox";

// The admin group as AppRouter builds it (guard, AdminLayout, a pathless
// RouteError boundary) with the real AdminRoutes and loaders, like
// ContentPages.test.tsx, plus a probe that prints the current URL and has
// a button for the browser's Back.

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
      <button type="button" onClick={() => navigate(-1)}>
        Browser Back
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

// Noon on December 9, 2026, local time. Only Date is faked, so the mock
// API's delay, the search delay and userEvent still run on real timers.
const NOW = new Date(2026, 11, 9, 12).getTime();
const DAY_MS = 24 * 60 * 60 * 1000;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
  authApi.resetMockAccounts();
  authApi.seedMockUsers();
  contentApi.resetMockContent();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

async function render(route: string, user: User | null = ADMIN) {
  await renderRoutes(routes, { route, user });
  return userEvent.setup();
}

type UserEvents = ReturnType<typeof userEvent.setup>;

// ---- Queries ----------------------------------------------------------

const heading = (name: string) =>
  screen.findByRole("heading", { level: 1, name });
const url = () => screen.getByText(/^URL /).textContent;
const waitForUrl = (expected: string) =>
  waitFor(() => expect(url()).toBe(`URL ${expected}`));
const back = (user: UserEvents) =>
  user.click(screen.getByRole("button", { name: "Browser Back" }));

// Opens Subjects, then Users from the nav, so there is a page before
// Users in the history for Back to return to.
async function renderUsersFromSubjects() {
  const user = await render("/admin/content");
  await heading("Subjects");
  await user.click(
    within(screen.getByRole("navigation", { name: "Main" })).getByRole("link", {
      name: "Users",
    }),
  );
  await heading("Users");
  return user;
}

// The toolbar.
const showGroup = () => screen.getByRole("group", { name: "Show" });
const listButton = (name: "Students" | "Admins") =>
  within(showGroup()).getByRole("button", { name });
const searchBox = () =>
  screen.getByRole("searchbox", { name: "Search by name" });
const sortMenu = () => screen.getByRole("combobox", { name: "Sort by" });
const sortLabels = () =>
  within(sortMenu())
    .getAllByRole("option")
    .map((o) => o.textContent);

// The list on show: "All Students" or "All Admins".
type ListTitle = "All Students" | "All Admins";
const region = (title: ListTitle = "All Students") =>
  screen.getByRole("region", { name: title });
const table = (title: ListTitle = "All Students") =>
  within(region(title)).getByRole("table", { name: title });
const pages = (title: ListTitle = "All Students") =>
  screen.getByRole("navigation", { name: `${title} pages` });
const rowNames = (title: ListTitle = "All Students") =>
  within(table(title))
    .getAllByRole("rowheader")
    .map((th) => within(th).getByRole("link").textContent);
const rowFor = (name: string, title: ListTitle = "All Students") =>
  within(table(title))
    .getByRole("rowheader", { name })
    .closest("tr") as HTMLElement;
// A row's cells after the name: email, score or cards, joined, actions.
const cellsOf = (name: string, title: ListTitle = "All Students") =>
  within(rowFor(name, title)).getAllByRole("cell");
// Waits for the list to show exactly these names, in order.
const waitForRows = (names: string[], title: ListTitle = "All Students") =>
  waitFor(() => expect(rowNames(title)).toEqual(names));

// The seeded account with this name, as the API has them.
async function student(name: string) {
  const page = await authApi.listStudents({
    query: name,
    sort: "joined",
    direction: "desc",
    page: 1,
  });
  const found = page.items.find((s) => s.name === name);
  if (!found) throw new Error(`No student named ${name}.`);
  return found;
}
async function admin(name: string) {
  const page = await authApi.listAdmins({
    query: name,
    sort: "joined",
    direction: "desc",
    page: 1,
  });
  const found = page.items.find((a) => a.name === name);
  if (!found) throw new Error(`No admin named ${name}.`);
  return found;
}

const NEWEST_STUDENTS = [
  "Maya Chen",
  "Jordan Patel",
  "Sam Okafor",
  "Priya Raman",
  "Lucas Moreau",
  "Aisha Bello",
  "Diego Alvarez",
  "Hana Suzuki",
  "Noah Fischer",
  "Zara Ahmed",
  "Ethan Brooks",
  "Leila Haddad",
  "Owen Gallagher",
  "Mei Lin",
  "Tomás Silva",
  "Grace Kim",
  "Ravi Shankar",
  "Chloé Dubois",
  "Kwame Mensah",
  "Sofia Rossi",
  "Ben Carter",
  "Yuki Tanaka",
  "Amara Nwosu",
  "Felix Wagner",
  "Isla Murray",
];

const NEWEST_ADMINS = [
  "Daniel Park",
  "Ruth Abernathy",
  "Kofi Asante",
  "Elena Petrova",
  "Marcus Reid",
  "Nina Ortiz",
];

describe("access", () => {
  it("sends guests to login", async () => {
    await render("/admin/users", null);
    expect(await heading("Login")).toBeInTheDocument();
  });

  it("doesn't let a student see the Users pages or a profile", async () => {
    const maya = await student("Maya Chen");
    const nina = await admin("Nina Ortiz");
    for (const route of [
      "/admin/users",
      "/admin/users?role=admins",
      `/admin/users/${maya.id}`,
      `/admin/users/${nina.id}`,
    ]) {
      await render(route, { ...ADMIN, role: "student" });
      expect(await heading("Unauthorized")).toBeInTheDocument();
      document.body.innerHTML = "";
    }
  });

  it("opens the Users page from the admin nav", async () => {
    const user = await render("/admin/content");
    await heading("Subjects");
    await user.click(
      within(screen.getByRole("navigation", { name: "Main" })).getByRole(
        "link",
        { name: "Users" },
      ),
    );
    expect(await heading("Users")).toBeInTheDocument();
    expect(url()).toBe("URL /admin/users");
  });
});

describe("toolbar", () => {
  it("has a Show group with Students pressed and Admins not, on a plain URL", async () => {
    await render("/admin/users");
    await heading("Users");
    expect(listButton("Students")).toHaveAttribute("aria-pressed", "true");
    expect(listButton("Admins")).toHaveAttribute("aria-pressed", "false");
  });

  it("has Admins pressed for role=admins", async () => {
    await render("/admin/users?role=admins");
    await heading("Users");
    expect(listButton("Admins")).toHaveAttribute("aria-pressed", "true");
    expect(listButton("Students")).toHaveAttribute("aria-pressed", "false");
  });

  it("has an empty search box labelled Search by name", async () => {
    await render("/admin/users");
    await heading("Users");
    expect(searchBox()).toHaveValue("");
  });

  it("lists the students' sorts as Sort: … with Newest joined chosen", async () => {
    await render("/admin/users");
    await heading("Users");
    expect(sortLabels()).toEqual([
      "Sort: Newest joined",
      "Sort: Oldest joined",
      "Sort: Name A–Z",
      "Sort: Name Z–A",
      "Sort: Highest score",
      "Sort: Lowest score",
    ]);
    expect(
      screen.getByRole("option", { name: "Sort: Newest joined" }),
    ).toHaveProperty("selected", true);
  });

  it("lists the admins' sorts with cards in place of scores", async () => {
    await render("/admin/users?role=admins");
    await heading("Users");
    expect(sortLabels()).toEqual([
      "Sort: Newest joined",
      "Sort: Oldest joined",
      "Sort: Name A–Z",
      "Sort: Name Z–A",
      "Sort: Most cards",
      "Sort: Fewest cards",
    ]);
  });

  it("shows the search and sort the URL names", async () => {
    await render("/admin/users?q=ch&sort=score&dir=asc");
    await heading("Users");
    expect(searchBox()).toHaveValue("ch");
    expect(
      screen.getByRole("option", { name: "Sort: Lowest score" }),
    ).toHaveProperty("selected", true);
  });

  it("has no separate sort direction button", async () => {
    await render("/admin/users");
    await heading("Users");
    expect(
      screen.queryByRole("button", {
        name: /asc|desc|direction|order|reverse/i,
      }),
    ).not.toBeInTheDocument();
  });
});

describe("Students list", () => {
  it("shows All Students with its count and the first ten, newest joined first", async () => {
    await render("/admin/users");
    expect(await heading("Users")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "All Students" }),
    ).toBeInTheDocument();
    expect(within(region()).getByText("25 students")).toBeInTheDocument();
    expect(within(region()).getByText("Showing 1 – 10")).toBeInTheDocument();
    expect(rowNames()).toEqual(NEWEST_STUDENTS.slice(0, 10));
  });

  it("has Name, Email, Average Score and Joined columns and an unlabeled Actions column", async () => {
    await render("/admin/users");
    await heading("Users");
    expect(
      within(table())
        .getAllByRole("columnheader")
        .map((th) => th.textContent),
    ).toEqual(["NAME", "EMAIL", "AVERAGE SCORE", "JOINED", "Actions"]);
  });

  it("links each name, as the row header, to the student's profile", async () => {
    await render("/admin/users");
    await heading("Users");
    for (const name of rowNames()) {
      const s = await student(name as string);
      expect(
        within(rowFor(s.name)).getByRole("link", { name: s.name }),
      ).toHaveAttribute("href", `/admin/users/${s.id}`);
    }
  });

  it("shows each student's email and join date", async () => {
    await render("/admin/users");
    await heading("Users");
    const [email, , joined] = cellsOf("Maya Chen");
    expect(email).toHaveTextContent("maya.chen@example.com");
    // Joined 2 days before December 9.
    const time = within(joined).getByText("December 7, 2026");
    expect(time.tagName).toBe("TIME");
    expect(time).toHaveAttribute(
      "dateTime",
      new Date(NOW - 2 * DAY_MS).toISOString(),
    );
    expect(cellsOf("Zara Ahmed")[2]).toHaveTextContent("November 16, 2026");
  });

  it("shows an accented name with its accent-free seeded email", async () => {
    await render("/admin/users?q=silva");
    await heading("Users");
    expect(rowNames()).toEqual(["Tomás Silva"]);
    expect(cellsOf("Tomás Silva")[0]).toHaveTextContent(
      "tomas.silva@example.com",
    );
  });

  it("shows a score as a percentage in its score band's color", async () => {
    await render("/admin/users");
    await heading("Users");
    for (const [name, score] of [
      ["Zara Ahmed", 100],
      ["Aisha Bello", 91],
      ["Sam Okafor", 88],
      ["Jordan Patel", 72],
      ["Diego Alvarez", 63],
      ["Priya Raman", 54],
      ["Hana Suzuki", 49],
    ] as const) {
      const cell = cellsOf(name)[1];
      expect(cell).toHaveTextContent(`${score}%`);
      expect(cell).toHaveClass(scoreTone(score).text);
    }
    // Different bands really do get different colors.
    expect(cellsOf("Zara Ahmed")[1]).not.toHaveClass(scoreTone(54).text);
  });

  it("shows a dash, read out as No tests yet, for a student with no tests", async () => {
    await render("/admin/users");
    await heading("Users");
    const cell = cellsOf("Maya Chen")[1];
    expect(cell).toHaveTextContent("—");
    expect(cell).not.toHaveTextContent("%");
    expect(within(cell).getByText("—")).toHaveAttribute("aria-hidden", "true");
    expect(
      within(rowFor("Maya Chen")).getByRole("cell", { name: "No tests yet" }),
    ).toBe(cell);
    // No score color for a missing score.
    for (const score of [100, 85, 75, 65, 50, 20]) {
      expect(cell).not.toHaveClass(scoreTone(score).text);
    }
    expect(cellsOf("Lucas Moreau")[1]).toHaveAccessibleName("No tests yet");
  });

  it("names each View Profile link after its student and links it to the profile", async () => {
    await render("/admin/users");
    await heading("Users");
    const maya = await student("Maya Chen");
    const link = within(rowFor("Maya Chen")).getByRole("link", {
      name: "View profile of Maya Chen",
    });
    expect(link).toHaveAttribute("href", `/admin/users/${maya.id}`);
    expect(link).toHaveTextContent("View profile");
    expect(
      within(table()).getAllByRole("link", { name: /^View profile of / }),
    ).toHaveLength(10);
  });

  it("opens a student's profile from View Profile or their name", async () => {
    const user = await render("/admin/users");
    await heading("Users");
    const jordan = await student("Jordan Patel");
    await user.click(
      screen.getByRole("link", { name: "View profile of Jordan Patel" }),
    );
    expect(await heading("Jordan Patel")).toBeInTheDocument();
    expect(url()).toBe(`URL /admin/users/${jordan.id}`);

    await back(user);
    await heading("Users");
    await user.click(within(table()).getByRole("link", { name: "Sam Okafor" }));
    expect(await heading("Sam Okafor")).toBeInTheDocument();
  });

  it("goes to pages 2 and 3 without putting the page in the URL", async () => {
    const user = await render("/admin/users");
    await heading("Users");
    const nav = pages();
    expect(within(nav).getByRole("button", { name: "Page 1" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(
      within(nav).getByRole("button", { name: "Previous" }),
    ).toHaveAttribute("aria-disabled", "true");

    await user.click(within(nav).getByRole("button", { name: "Next" }));
    expect(await screen.findByText("Showing 11 – 20")).toBeInTheDocument();
    expect(rowNames()).toEqual(NEWEST_STUDENTS.slice(10, 20));
    expect(within(nav).getByRole("button", { name: "Page 2" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    // Page 2's scores and dashes follow the same rules.
    expect(cellsOf("Tomás Silva")[1]).toHaveTextContent("40%");
    expect(cellsOf("Tomás Silva")[1]).toHaveClass(scoreTone(40).text);
    expect(cellsOf("Leila Haddad")[1]).toHaveAccessibleName("No tests yet");
    expect(url()).toBe("URL /admin/users");

    await user.click(within(nav).getByRole("button", { name: "Page 3" }));
    expect(await screen.findByText("Showing 21 – 25")).toBeInTheDocument();
    expect(rowNames()).toEqual(NEWEST_STUDENTS.slice(20));
    expect(within(nav).getByRole("button", { name: "Next" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(url()).toBe("URL /admin/users");
  });

  it("leaves admins out of the list", async () => {
    await authApi.createAdmin("grace@example.com", "pass1234");
    await render("/admin/users");
    await heading("Users");
    expect(screen.getByText("25 students")).toBeInTheDocument();
    expect(screen.queryByText("grace@example.com")).not.toBeInTheDocument();
    expect(screen.queryByText("Daniel Park")).not.toBeInTheDocument();
  });

  it("lists a new signup first, with no score yet", async () => {
    vi.setSystemTime(NOW + 60_000);
    await authApi.signup("Ada Lovelace", "ada@example.com", "pass1234");
    await render("/admin/users");
    await heading("Users");
    expect(screen.getByText("26 students")).toBeInTheDocument();
    expect(rowNames()[0]).toBe("Ada Lovelace");
    expect(cellsOf("Ada Lovelace")[1]).toHaveAccessibleName("No tests yet");
    expect(cellsOf("Ada Lovelace")[2]).toHaveTextContent("December 9, 2026");
  });

  it("shows no page buttons when every student fits on one page", async () => {
    authApi.resetMockAccounts();
    for (let i = 1; i <= 10; i++) {
      await authApi.signup(`Student ${i}`, `s${i}@example.com`, "pass1234");
    }
    await render("/admin/users");
    await heading("Users");
    expect(screen.getByText("10 students")).toBeInTheDocument();
    expect(rowNames()).toHaveLength(10);
    expect(screen.queryByText(/^Showing/)).not.toBeInTheDocument();
    expect(
      screen.queryByRole("navigation", { name: "All Students pages" }),
    ).not.toBeInTheDocument();
  });

  it("counts a single student in the singular", async () => {
    authApi.resetMockAccounts();
    await authApi.signup("Ada Lovelace", "ada@example.com", "pass1234");
    await render("/admin/users");
    await heading("Users");
    expect(screen.getByText("1 student")).toBeInTheDocument();
    expect(rowNames()).toEqual(["Ada Lovelace"]);
  });

  it("says there are no students yet instead of an empty table", async () => {
    authApi.resetMockAccounts();
    await render("/admin/users");
    await heading("Users");
    expect(
      within(region()).getByText("There are no students yet."),
    ).toBeInTheDocument();
    expect(within(region()).getByText("0 students")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("navigation", { name: "All Students pages" }),
    ).not.toBeInTheDocument();
  });

  it("says there are no students named the search when it finds no one", async () => {
    await render("/admin/users?q=zzz");
    await heading("Users");
    expect(
      within(region()).getByText("There are no students named “zzz”."),
    ).toBeInTheDocument();
    expect(within(region()).getByText("0 students")).toBeInTheDocument();
    expect(
      screen.queryByText("There are no students yet."),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });
});

describe("Admins list", () => {
  it("shows All Admins with its count and every admin, newest joined first", async () => {
    await render("/admin/users?role=admins");
    await heading("Users");
    expect(
      screen.getByRole("heading", { level: 2, name: "All Admins" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "All Students" }),
    ).not.toBeInTheDocument();
    expect(
      within(region("All Admins")).getByText("6 admins"),
    ).toBeInTheDocument();
    expect(rowNames("All Admins")).toEqual(NEWEST_ADMINS);
    // One page, so no page buttons.
    expect(
      screen.queryByRole("navigation", { name: "All Admins pages" }),
    ).not.toBeInTheDocument();
  });

  it("has Name, Email, Cards Created and Joined columns and an unlabeled Actions column", async () => {
    await render("/admin/users?role=admins");
    await heading("Users");
    expect(
      within(table("All Admins"))
        .getAllByRole("columnheader")
        .map((th) => th.textContent),
    ).toEqual(["NAME", "EMAIL", "CARDS CREATED", "JOINED", "Actions"]);
  });

  it("shows each admin's email, cards created as a plain number, and join date", async () => {
    await render("/admin/users?role=admins");
    await heading("Users");
    const [email, cards, joined] = cellsOf("Nina Ortiz", "All Admins");
    expect(email).toHaveTextContent("nina.ortiz@example.com");
    expect(cards.textContent).toBe("64");
    const time = within(joined).getByText("August 11, 2026");
    expect(time.tagName).toBe("TIME");
    expect(time).toHaveAttribute(
      "dateTime",
      new Date(NOW - 120 * DAY_MS).toISOString(),
    );

    expect(cellsOf("Daniel Park", "All Admins")[1].textContent).toBe("0");
    // Cards aren't a score: no % and no score color.
    for (const score of [100, 85, 75, 65, 50, 20]) {
      expect(cards).not.toHaveClass(scoreTone(score).text);
    }
  });

  it("links each admin's name and View Profile to their profile", async () => {
    await render("/admin/users?role=admins");
    await heading("Users");
    const nina = await admin("Nina Ortiz");
    const row = rowFor("Nina Ortiz", "All Admins");
    expect(
      within(row).getByRole("link", { name: "Nina Ortiz" }),
    ).toHaveAttribute("href", `/admin/users/${nina.id}`);
    const view = within(row).getByRole("link", {
      name: "View profile of Nina Ortiz",
    });
    expect(view).toHaveAttribute("href", `/admin/users/${nina.id}`);
    expect(view).toHaveTextContent("View profile");
  });

  it("opens an admin's profile from View Profile", async () => {
    const user = await render("/admin/users?role=admins");
    await heading("Users");
    const kofi = await admin("Kofi Asante");
    await user.click(
      screen.getByRole("link", { name: "View profile of Kofi Asante" }),
    );
    expect(await heading("Kofi Asante")).toBeInTheDocument();
    expect(url()).toBe(`URL /admin/users/${kofi.id}`);
  });

  it("leaves students out of the list", async () => {
    await render("/admin/users?role=admins");
    await heading("Users");
    expect(screen.queryByText("Maya Chen")).not.toBeInTheDocument();
  });

  it("pages admins 10 at a time with the same page buttons", async () => {
    for (let i = 1; i <= 6; i++) {
      vi.setSystemTime(NOW + i * 1000);
      await authApi.createAdmin(`new${i}@example.com`, "pass1234");
    }
    const user = await render("/admin/users?role=admins");
    await heading("Users");
    expect(screen.getByText("12 admins")).toBeInTheDocument();
    expect(rowNames("All Admins")[0]).toBe("new6");
    await user.click(
      within(pages("All Admins")).getByRole("button", { name: "Next" }),
    );
    await waitForRows(["Marcus Reid", "Nina Ortiz"], "All Admins");
    expect(url()).toBe("URL /admin/users?role=admins");
  });

  it("counts a single admin in the singular", async () => {
    authApi.resetMockAccounts();
    await authApi.createAdmin("grace@example.com", "pass1234");
    await render("/admin/users?role=admins");
    await heading("Users");
    expect(screen.getByText("1 admin")).toBeInTheDocument();
  });

  it("says there are no admins yet instead of an empty table", async () => {
    authApi.resetMockAccounts();
    await render("/admin/users?role=admins");
    await heading("Users");
    expect(
      within(region("All Admins")).getByText("There are no admins yet."),
    ).toBeInTheDocument();
    expect(
      within(region("All Admins")).getByText("0 admins"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("says there are no admins named the search when it finds no one", async () => {
    await render("/admin/users?role=admins&q=%20maya%20");
    await heading("Users");
    // The search is shown trimmed.
    expect(
      within(region("All Admins")).getByText(
        "There are no admins named “maya”.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("There are no admins yet."),
    ).not.toBeInTheDocument();
  });

  it("raises an admin's Cards created when they add a card on New Card", async () => {
    const nina = await admin("Nina Ortiz");
    const asNina: User = {
      id: nina.id,
      name: nina.name,
      email: nina.email,
      role: "admin",
      joinedAt: nina.joinedAt,
    };
    const user = await render(
      "/admin/content/javascript/js-scope/cards/new",
      asNina,
    );
    await heading("New Card");
    await user.type(screen.getByLabelText("Question"), "Q?");
    await user.type(screen.getByLabelText("Answer"), "A.");
    await user.click(screen.getByRole("button", { name: "Add card" }));
    expect(await screen.findByText("Card added.")).toBeInTheDocument();

    await user.click(
      within(screen.getByRole("navigation", { name: "Main" })).getByRole(
        "link",
        { name: "Users" },
      ),
    );
    await heading("Users");
    await user.click(listButton("Admins"));
    await waitFor(() =>
      expect(cellsOf("Nina Ortiz", "All Admins")[1].textContent).toBe("65"),
    );
    // Nobody else's count moved.
    expect(cellsOf("Marcus Reid", "All Admins")[1].textContent).toBe("41");
  });
});

describe("searching", () => {
  it("searches the list once typing stops, putting the search in the URL", async () => {
    const user = await render("/admin/users");
    await heading("Users");
    await user.type(searchBox(), "ch");
    // Not yet: the search waits for typing to pause.
    expect(url()).toBe("URL /admin/users");

    await waitForUrl("/admin/users?q=ch");
    await waitForRows(["Maya Chen", "Noah Fischer", "Chloé Dubois"]);
    expect(screen.getByText("3 students")).toBeInTheDocument();
    expect(searchBox()).toHaveValue("ch");
  });

  it("ignores case and the spaces around the search", async () => {
    const user = await render("/admin/users");
    await heading("Users");
    await user.type(searchBox(), "  OKAFOR ");
    await waitForUrl("/admin/users?q=OKAFOR");
    await waitForRows(["Sam Okafor"]);
    expect(searchBox()).toHaveValue("  OKAFOR ");
  });

  it("drops q from the URL when the search is cleared, showing everyone again", async () => {
    const user = await render("/admin/users?q=ch");
    await heading("Users");
    expect(rowNames()).toHaveLength(3);
    await user.clear(searchBox());
    await waitForUrl("/admin/users");
    await waitFor(() => expect(screen.getByText("25 students")).toBeVisible());
  });

  it("says there are no students named a typed search that finds no one", async () => {
    const user = await render("/admin/users");
    await heading("Users");
    await user.type(searchBox(), "zzz");
    expect(
      await screen.findByText("There are no students named “zzz”."),
    ).toBeInTheDocument();
  });

  it("searches admins in the Admins list", async () => {
    const user = await render("/admin/users?role=admins");
    await heading("Users");
    await user.type(searchBox(), "an");
    await waitForUrl("/admin/users?role=admins&q=an");
    await waitForRows(["Daniel Park", "Kofi Asante"], "All Admins");
  });

  it("keeps the text as typed across a pause, trailing space included", async () => {
    const user = await render("/admin/users");
    await heading("Users");
    await user.type(searchBox(), "maya ");
    // The URL gets the trimmed search; the box keeps its space.
    await waitForUrl("/admin/users?q=maya");
    await new Promise((resolve) => setTimeout(resolve, SEARCH_DELAY_MS + 100));
    expect(searchBox()).toHaveValue("maya ");

    await user.type(searchBox(), "c");
    expect(searchBox()).toHaveValue("maya c");
    await waitForUrl("/admin/users?q=maya+c");
    expect(searchBox()).toHaveValue("maya c");
    // "maya c" is in "Maya Chen", space and all.
    await waitForRows(["Maya Chen"]);
  });

  it("replaces the URL instead of adding a history entry", async () => {
    const user = await renderUsersFromSubjects();
    await user.type(searchBox(), "maya");
    await waitForUrl("/admin/users?q=maya");

    // Back skips the unsearched list and leaves Users.
    await back(user);
    expect(await heading("Subjects")).toBeInTheDocument();
    expect(url()).toBe("URL /admin/content");
  });

  it("pages through the search results with the same search, page 1 after each new search", async () => {
    const user = await render("/admin/users?q=a");
    await heading("Users");
    // "a" is in 23 names, not Mei Lin or Chloé Dubois.
    expect(screen.getByText("23 students")).toBeInTheDocument();
    const withA = NEWEST_STUDENTS.filter((n) => n.toLowerCase().includes("a"));
    await user.click(within(pages()).getByRole("button", { name: "Page 2" }));
    await waitForRows(withA.slice(10, 20));
    await user.click(within(pages()).getByRole("button", { name: "Page 3" }));
    await waitForRows(withA.slice(20));
    expect(url()).toBe("URL /admin/users?q=a");

    // A new search starts again from page 1.
    await user.clear(searchBox());
    await user.type(searchBox(), "e");
    await waitForUrl("/admin/users?q=e");
    const withE = NEWEST_STUDENTS.filter((n) => n.toLowerCase().includes("e"));
    expect(withE.length).toBeGreaterThan(10);
    await waitForRows(withE.slice(0, 10));
    expect(screen.getByText("Showing 1 – 10")).toBeInTheDocument();
    expect(
      within(pages()).getByRole("button", { name: "Page 1" }),
    ).toHaveAttribute("aria-current", "page");
  });

  describe("search delay", () => {
    // Real timers until the page has loaded (the mock API waits on a
    // timer), then fake ones so the delay can be stepped through exactly.
    // Typing goes through fireEvent: userEvent makes Testing Library wait
    // on a setTimeout(0) after each action, which a stopped clock never
    // runs.
    async function renderThenFakeTimers(route = "/admin/users") {
      await render(route);
      await heading("Users");
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
      vi.setSystemTime(NOW);
    }
    const typeText = (value: string) =>
      fireEvent.change(searchBox(), { target: { value } });
    const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));
    // Lets the navigation and its loader (whose delay is a timer) finish,
    // a few timer steps at a time.
    async function settle() {
      for (let i = 0; i < 5; i++) {
        await act(async () => {
          await vi.advanceTimersByTimeAsync(10);
        });
      }
    }

    it("waits 300 ms", () => {
      expect(SEARCH_DELAY_MS).toBe(300);
    });

    it("searches 300 ms after the last keystroke, not before", async () => {
      const spy = vi.spyOn(authApi, "listStudents");
      await renderThenFakeTimers();
      spy.mockClear();
      typeText("chen");

      advance(SEARCH_DELAY_MS - 1);
      await act(async () => {});
      expect(spy).not.toHaveBeenCalled();
      expect(url()).toBe("URL /admin/users");

      advance(1);
      await settle();
      expect(url()).toBe("URL /admin/users?q=chen");
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy.mock.calls[0][0]).toMatchObject({
        query: "chen",
        sort: "joined",
        direction: "desc",
        page: 1,
      });
      expect(rowNames()).toEqual(["Maya Chen"]);
    });

    it("restarts the wait with each keystroke and searches once, for the whole text", async () => {
      const spy = vi.spyOn(authApi, "listStudents");
      await renderThenFakeTimers();
      spy.mockClear();

      typeText("m");
      advance(200);
      typeText("ma");
      advance(200);
      typeText("may");
      advance(299);
      // 699 ms since the first key, but only 299 since the last.
      await act(async () => {});
      expect(spy).not.toHaveBeenCalled();

      advance(1);
      await settle();
      expect(url()).toBe("URL /admin/users?q=may");
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy.mock.calls[0][0]).toMatchObject({ query: "may" });
    });

    it("doesn't search again when the text only gains spaces", async () => {
      const spy = vi.spyOn(authApi, "listStudents");
      await renderThenFakeTimers("/admin/users?q=ch");
      spy.mockClear();
      typeText(" ch  ");
      advance(SEARCH_DELAY_MS);
      await settle();
      expect(spy).not.toHaveBeenCalled();
      expect(url()).toBe("URL /admin/users?q=ch");
    });
  });
});

describe("sorting", () => {
  async function sortBy(user: UserEvents, label: string) {
    await user.selectOptions(sortMenu(), `Sort: ${label}`);
  }

  it("sorts students by name A–Z, putting sort=name in the URL", async () => {
    const user = await render("/admin/users");
    await heading("Users");
    await sortBy(user, "Name A–Z");
    await waitForUrl("/admin/users?sort=name");
    await waitForRows([
      "Aisha Bello",
      "Amara Nwosu",
      "Ben Carter",
      "Chloé Dubois",
      "Diego Alvarez",
      "Ethan Brooks",
      "Felix Wagner",
      "Grace Kim",
      "Hana Suzuki",
      "Isla Murray",
    ]);
    expect(
      screen.getByRole("option", { name: "Sort: Name A–Z" }),
    ).toHaveProperty("selected", true);
  });

  it("puts each students' sort in the URL, leaving out default directions", async () => {
    const user = await render("/admin/users");
    await heading("Users");
    for (const [label, search] of [
      ["Name Z–A", "?sort=name&dir=desc"],
      ["Highest score", "?sort=score"],
      ["Lowest score", "?sort=score&dir=asc"],
      ["Oldest joined", "?dir=asc"],
      ["Newest joined", ""],
    ] as const) {
      await sortBy(user, label);
      await waitForUrl(`/admin/users${search}`);
    }
  });

  it("sorts by highest score with untested students last, across pages", async () => {
    const user = await render("/admin/users?sort=score");
    await heading("Users");
    expect(rowNames()[0]).toBe("Zara Ahmed");
    await user.click(within(pages()).getByRole("button", { name: "Page 3" }));
    await waitForRows([
      "Tomás Silva",
      "Maya Chen",
      "Lucas Moreau",
      "Leila Haddad",
      "Sofia Rossi",
    ]);
    expect(url()).toBe("URL /admin/users?sort=score");
  });

  it("sorts admins by most and fewest cards", async () => {
    const user = await render("/admin/users?role=admins");
    await heading("Users");
    await sortBy(user, "Most cards");
    await waitForUrl("/admin/users?role=admins&sort=cards");
    await waitForRows(
      [
        "Nina Ortiz",
        "Marcus Reid",
        "Elena Petrova",
        "Kofi Asante",
        "Ruth Abernathy",
        "Daniel Park",
      ],
      "All Admins",
    );
    await sortBy(user, "Fewest cards");
    await waitForUrl("/admin/users?role=admins&sort=cards&dir=asc");
    await waitForRows(NEWEST_ADMINS, "All Admins");
  });

  it("keeps the search when the sort changes", async () => {
    const user = await render("/admin/users?q=ch");
    await heading("Users");
    await sortBy(user, "Name A–Z");
    await waitForUrl("/admin/users?q=ch&sort=name");
    await waitForRows(["Chloé Dubois", "Maya Chen", "Noah Fischer"]);
    expect(searchBox()).toHaveValue("ch");
  });

  it("replaces the history entry, so Back leaves Users for the page before it", async () => {
    const user = await renderUsersFromSubjects();
    await sortBy(user, "Name Z–A");
    await waitForUrl("/admin/users?sort=name&dir=desc");
    await waitForRows([
      "Zara Ahmed",
      "Yuki Tanaka",
      "Tomás Silva",
      "Sofia Rossi",
      "Sam Okafor",
      "Ravi Shankar",
      "Priya Raman",
      "Owen Gallagher",
      "Noah Fischer",
      "Mei Lin",
    ]);

    await back(user);
    expect(await heading("Subjects")).toBeInTheDocument();
    expect(url()).toBe("URL /admin/content");
  });

  it("goes back to page 1 when the sort changes", async () => {
    const user = await render("/admin/users");
    await heading("Users");
    await user.click(within(pages()).getByRole("button", { name: "Page 2" }));
    expect(await screen.findByText("Showing 11 – 20")).toBeInTheDocument();

    await sortBy(user, "Oldest joined");
    await waitForRows([...NEWEST_STUDENTS].reverse().slice(0, 10));
    expect(screen.getByText("Showing 1 – 10")).toBeInTheDocument();
    expect(
      within(pages()).getByRole("button", { name: "Page 1" }),
    ).toHaveAttribute("aria-current", "page");
  });

  it("falls back to Newest joined for a sort the list doesn't have", async () => {
    await render("/admin/users?role=admins&sort=score");
    await heading("Users");
    expect(rowNames("All Admins")).toEqual(NEWEST_ADMINS);
    expect(
      screen.getByRole("option", { name: "Sort: Newest joined" }),
    ).toHaveProperty("selected", true);
  });
});

describe("switching lists", () => {
  it("shows the admins, newest joined, putting role=admins in the URL", async () => {
    const user = await render("/admin/users");
    await heading("Users");
    await user.click(listButton("Admins"));
    await waitForUrl("/admin/users?role=admins");
    await waitForRows(NEWEST_ADMINS, "All Admins");
    expect(listButton("Admins")).toHaveAttribute("aria-pressed", "true");
    expect(listButton("Students")).toHaveAttribute("aria-pressed", "false");

    await user.click(listButton("Students"));
    await waitForUrl("/admin/users");
    await waitForRows(NEWEST_STUDENTS.slice(0, 10));
  });

  it("keeps the search", async () => {
    const user = await render("/admin/users?q=an");
    await heading("Users");
    await user.click(listButton("Admins"));
    await waitForUrl("/admin/users?role=admins&q=an");
    await waitForRows(["Daniel Park", "Kofi Asante"], "All Admins");
    expect(searchBox()).toHaveValue("an");
  });

  it("keeps search text typed but not yet searched", async () => {
    const user = await render("/admin/users");
    await heading("Users");
    await user.type(searchBox(), "an");
    await user.click(listButton("Admins"));
    await waitForUrl("/admin/users?role=admins&q=an");
    await waitForRows(["Daniel Park", "Kofi Asante"], "All Admins");
  });

  it("carries a name sort over with its direction", async () => {
    const user = await render("/admin/users?sort=name&dir=desc");
    await heading("Users");
    await user.click(listButton("Admins"));
    await waitForUrl("/admin/users?role=admins&sort=name&dir=desc");
    await waitForRows(
      [
        "Ruth Abernathy",
        "Nina Ortiz",
        "Marcus Reid",
        "Kofi Asante",
        "Elena Petrova",
        "Daniel Park",
      ],
      "All Admins",
    );
    expect(
      screen.getByRole("option", { name: "Sort: Name Z–A" }),
    ).toHaveProperty("selected", true);
  });

  it("carries a joined sort over with its direction", async () => {
    const user = await render("/admin/users?role=admins&dir=asc");
    await heading("Users");
    await user.click(listButton("Students"));
    await waitForUrl("/admin/users?dir=asc");
    await waitForRows([...NEWEST_STUDENTS].reverse().slice(0, 10));
  });

  it("resets a score sort to Newest joined", async () => {
    const user = await render("/admin/users?q=a&sort=score&dir=asc");
    await heading("Users");
    await user.click(listButton("Admins"));
    await waitForUrl("/admin/users?role=admins&q=a");
    expect(
      screen.getByRole("option", { name: "Sort: Newest joined" }),
    ).toHaveProperty("selected", true);
  });

  it("resets a cards sort to Newest joined", async () => {
    const user = await render("/admin/users?role=admins&sort=cards");
    await heading("Users");
    await user.click(listButton("Students"));
    await waitForUrl("/admin/users");
    await waitForRows(NEWEST_STUDENTS.slice(0, 10));
  });

  it("replaces the history entry, so Back leaves Users for the page before it", async () => {
    const user = await renderUsersFromSubjects();
    await user.click(listButton("Admins"));
    await waitForUrl("/admin/users?role=admins");
    await waitForRows(NEWEST_ADMINS, "All Admins");

    await back(user);
    expect(await heading("Subjects")).toBeInTheDocument();
    expect(url()).toBe("URL /admin/content");
  });

  it("takes one Back to leave Users after a search, a sort and a switch", async () => {
    const user = await renderUsersFromSubjects();
    await user.type(searchBox(), "an");
    await waitForUrl("/admin/users?q=an");
    await user.selectOptions(sortMenu(), "Sort: Name Z–A");
    await waitForUrl("/admin/users?q=an&sort=name&dir=desc");
    await user.click(listButton("Admins"));
    await waitForUrl("/admin/users?role=admins&q=an&sort=name&dir=desc");
    await waitForRows(["Kofi Asante", "Daniel Park"], "All Admins");

    await back(user);
    expect(await heading("Subjects")).toBeInTheDocument();
    expect(url()).toBe("URL /admin/content");
  });

  it("does nothing when the list already showing is pressed", async () => {
    const spy = vi.spyOn(authApi, "listStudents");
    const user = await render("/admin/users?q=ch");
    await heading("Users");
    spy.mockClear();
    await user.click(listButton("Students"));
    expect(url()).toBe("URL /admin/users?q=ch");
    expect(spy).not.toHaveBeenCalled();
  });

  it("starts the other list on page 1", async () => {
    for (let i = 1; i <= 6; i++) {
      vi.setSystemTime(NOW + i * 1000);
      await authApi.createAdmin(`new${i}@example.com`, "pass1234");
    }
    const user = await render("/admin/users");
    await heading("Users");
    await user.click(within(pages()).getByRole("button", { name: "Page 3" }));
    expect(await screen.findByText("Showing 21 – 25")).toBeInTheDocument();
    await user.click(listButton("Admins"));
    expect(await screen.findByText("Showing 1 – 10")).toBeInTheDocument();
    expect(rowNames("All Admins")[0]).toBe("new6");
  });
});

describe("Back from a profile", () => {
  it("restores the searched and sorted list from the URL", async () => {
    const user = await render(
      "/admin/users?role=admins&q=an&sort=name&dir=desc",
    );
    await heading("Users");
    const kofi = await admin("Kofi Asante");
    await user.click(
      screen.getByRole("link", { name: "View profile of Kofi Asante" }),
    );
    expect(await heading("Kofi Asante")).toBeInTheDocument();
    expect(url()).toBe(`URL /admin/users/${kofi.id}`);

    await back(user);
    expect(await heading("Users")).toBeInTheDocument();
    expect(url()).toBe("URL /admin/users?role=admins&q=an&sort=name&dir=desc");
    expect(listButton("Admins")).toHaveAttribute("aria-pressed", "true");
    expect(searchBox()).toHaveValue("an");
    expect(
      screen.getByRole("option", { name: "Sort: Name Z–A" }),
    ).toHaveProperty("selected", true);
    expect(rowNames("All Admins")).toEqual(["Kofi Asante", "Daniel Park"]);
  });

  it("restores a search typed on the page", async () => {
    const user = await render("/admin/users");
    await heading("Users");
    await user.type(searchBox(), "ch");
    await waitForRows(["Maya Chen", "Noah Fischer", "Chloé Dubois"]);
    await user.click(
      within(table()).getByRole("link", { name: "Noah Fischer" }),
    );
    expect(await heading("Noah Fischer")).toBeInTheDocument();

    await back(user);
    await heading("Users");
    expect(url()).toBe("URL /admin/users?q=ch");
    expect(searchBox()).toHaveValue("ch");
    expect(rowNames()).toEqual(["Maya Chen", "Noah Fischer", "Chloé Dubois"]);
  });
});

describe("URL changes from outside the toolbar", () => {
  // Not stated in the feature description; see the report. When the URL
  // changes while the page stays open (here, the nav's Users link on a
  // searched list), the search box should follow the URL and not send its
  // old text back to it.
  it("clears the search box and keeps the plain list after the nav's Users link", async () => {
    const user = await render("/admin/users");
    await heading("Users");
    await user.type(searchBox(), "maya");
    await waitForUrl("/admin/users?q=maya");
    await waitForRows(["Maya Chen"]);

    await user.click(
      within(screen.getByRole("navigation", { name: "Main" })).getByRole(
        "link",
        { name: "Users" },
      ),
    );
    await waitForUrl("/admin/users");
    // Longer than the search delay, in case the old search is sent again.
    await new Promise((resolve) => setTimeout(resolve, SEARCH_DELAY_MS + 200));
    expect(url()).toBe("URL /admin/users");
    expect(searchBox()).toHaveValue("");
    expect(rowNames()).toEqual(NEWEST_STUDENTS.slice(0, 10));
  });
});

describe("loading a new search or sort", () => {
  // Holds the next listStudents call until the test lets it go.
  function holdNextStudentsCall() {
    let release: () => void = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    const real = authApi.listStudents;
    vi.spyOn(authApi, "listStudents").mockImplementationOnce(
      async (options) => {
        await held;
        return real(options);
      },
    );
    return () => act(() => release());
  }
  // The list's busy flag, which dims it as paging does.
  const busy = () =>
    region().querySelector("[aria-busy]")?.getAttribute("aria-busy");

  it("marks the list busy until the new sort's first page arrives", async () => {
    const user = await render("/admin/users");
    await heading("Users");
    expect(busy()).toBe("false");

    const release = holdNextStudentsCall();
    await user.selectOptions(sortMenu(), "Sort: Name A–Z");
    await waitFor(() => expect(busy()).toBe("true"));
    // Still the old list underneath.
    expect(rowNames()[0]).toBe("Maya Chen");

    await release();
    await waitFor(() => expect(rowNames()[0]).toBe("Aisha Bello"));
    await waitFor(() => expect(busy()).toBe("false"));
    expect(url()).toBe("URL /admin/users?sort=name");
  });
});

describe("page buttons while a search or sort loads", () => {
  // Holds every call of the list's API until `release()`, once `hold()`.
  function holdLists() {
    const wait = gate();
    let holding = false;
    const realStudents = authApi.listStudents;
    const realAdmins = authApi.listAdmins;
    vi.spyOn(authApi, "listStudents").mockImplementation(async (options) => {
      if (holding) await wait.promise;
      return realStudents(options);
    });
    vi.spyOn(authApi, "listAdmins").mockImplementation(async (options) => {
      if (holding) await wait.promise;
      return realAdmins(options);
    });
    return {
      hold: () => {
        holding = true;
      },
      release: async () => {
        holding = false;
        await act(async () => wait.release());
      },
    };
  }
  const busy = (title: ListTitle) =>
    region(title).querySelector("[aria-busy]")?.getAttribute("aria-busy");
  const state = (title: ListTitle, name: string) =>
    within(pages(title))
      .getByRole("button", { name })
      .getAttribute("aria-disabled");

  it("turns the Students page buttons off while a sort loads, then on again", async () => {
    const held = holdLists();
    const user = await render("/admin/users");
    await heading("Users");
    held.hold();
    await user.selectOptions(sortMenu(), "Sort: Name A–Z");
    await waitFor(() => expect(busy("All Students")).toBe("true"));
    for (const name of ["Page 1", "Page 2", "Page 3", "Next"]) {
      expect(state("All Students", name)).toBe("true");
    }
    // They really do nothing: no page of the old list is fetched.
    const spy = vi.mocked(authApi.listStudents);
    spy.mockClear();
    for (const name of ["Page 2", "Next"]) {
      await user.click(
        within(pages("All Students")).getByRole("button", { name }),
      );
    }
    expect(spy).not.toHaveBeenCalled();

    await held.release();
    await waitForRows(
      [
        "Aisha Bello",
        "Amara Nwosu",
        "Ben Carter",
        "Chloé Dubois",
        "Diego Alvarez",
        "Ethan Brooks",
        "Felix Wagner",
        "Grace Kim",
        "Hana Suzuki",
        "Isla Murray",
      ],
      "All Students",
    );
    await waitFor(() => expect(busy("All Students")).toBe("false"));
    expect(state("All Students", "Page 2")).not.toBe("true");
    expect(state("All Students", "Next")).toBe("false");
  });

  it("turns the Students page buttons off while a search loads", async () => {
    const held = holdLists();
    const user = await render("/admin/users");
    await heading("Users");
    held.hold();
    await user.type(searchBox(), "a");
    await waitFor(() => expect(busy("All Students")).toBe("true"));
    expect(state("All Students", "Page 2")).toBe("true");
    expect(state("All Students", "Next")).toBe("true");
    await held.release();
    await waitFor(() => expect(busy("All Students")).toBe("false"));
  });

  it("leaves the Students page buttons on while another page loads", async () => {
    const held = holdLists();
    const user = await render("/admin/users");
    await heading("Users");
    held.hold();
    await user.click(
      within(pages("All Students")).getByRole("button", { name: "Page 2" }),
    );
    await waitFor(() => expect(busy("All Students")).toBe("true"));
    expect(state("All Students", "Page 1")).not.toBe("true");
    expect(state("All Students", "Page 3")).not.toBe("true");
    await held.release();
    await waitFor(() => expect(busy("All Students")).toBe("false"));
  });

  describe("Admins", () => {
    async function openAdmins() {
      // Twelve admins, so there is a second page.
      for (let i = 1; i <= 6; i++) {
        vi.setSystemTime(NOW + i * 1000);
        await authApi.createAdmin(`new${i}@example.com`, "pass1234");
      }
      const held = holdLists();
      const user = await render("/admin/users?role=admins");
      await heading("Users");
      return { held, user };
    }

    it("turns the Admins page buttons off while a sort loads, then on again", async () => {
      const { held, user } = await openAdmins();
      held.hold();
      await user.selectOptions(sortMenu(), "Sort: Name A–Z");
      await waitFor(() => expect(busy("All Admins")).toBe("true"));
      for (const name of ["Page 1", "Page 2", "Next"]) {
        expect(state("All Admins", name)).toBe("true");
      }
      await held.release();
      await waitFor(() => expect(busy("All Admins")).toBe("false"));
      expect(state("All Admins", "Page 2")).not.toBe("true");
    });

    it("turns the Admins page buttons off while a search loads", async () => {
      const { held, user } = await openAdmins();
      held.hold();
      await user.type(searchBox(), "e");
      await waitFor(() => expect(busy("All Admins")).toBe("true"));
      expect(state("All Admins", "Page 2")).toBe("true");
      await held.release();
      await waitFor(() => expect(busy("All Admins")).toBe("false"));
    });

    it("leaves the Admins page buttons on while another page loads", async () => {
      const { held, user } = await openAdmins();
      held.hold();
      await user.click(
        within(pages("All Admins")).getByRole("button", { name: "Next" }),
      );
      await waitFor(() => expect(busy("All Admins")).toBe("true"));
      expect(state("All Admins", "Page 1")).not.toBe("true");
      await held.release();
      await waitFor(() => expect(busy("All Admins")).toBe("false"));
    });
  });
});

describe("a sort and a search picked one after the other, while the first loads", () => {
  function holdAll() {
    const wait = gate();
    const real = authApi.listStudents;
    const spy = vi
      .spyOn(authApi, "listStudents")
      .mockImplementation(async (options) => {
        await wait.promise;
        return real(options);
      });
    return { spy, release: () => act(async () => wait.release()) };
  }
  // Every student with "an" in their name, A–Z.
  const MATCHES = NEWEST_STUDENTS.filter((name) =>
    name.toLowerCase().includes("an"),
  ).sort();

  it("keeps the search when a sort is picked while it loads", async () => {
    const user = await render("/admin/users");
    await heading("Users");
    const held = holdAll();
    held.spy.mockClear();
    await user.type(searchBox(), "an");
    await waitFor(() =>
      expect(held.spy).toHaveBeenLastCalledWith(
        expect.objectContaining({ query: "an" }),
      ),
    );
    await user.selectOptions(sortMenu(), "Sort: Name A–Z");

    await held.release();
    await waitForUrl("/admin/users?q=an&sort=name");
    await waitForRows(MATCHES);
    expect(searchBox()).toHaveValue("an");
    expect(
      (sortMenu() as HTMLSelectElement).selectedOptions[0].textContent,
    ).toBe("Sort: Name A–Z");
  });

  it("keeps the sort when a search is typed while it loads", async () => {
    const user = await render("/admin/users");
    await heading("Users");
    const held = holdAll();
    held.spy.mockClear();
    await user.selectOptions(sortMenu(), "Sort: Name A–Z");
    await waitFor(() => expect(held.spy).toHaveBeenCalled());
    await user.type(searchBox(), "an");
    await waitFor(() =>
      expect(held.spy).toHaveBeenLastCalledWith(
        expect.objectContaining({ query: "an", sort: "name" }),
      ),
    );

    await held.release();
    await waitForUrl("/admin/users?q=an&sort=name");
    await waitForRows(MATCHES);
  });
});

describe("toolbar choices made while a search is still being typed", () => {
  // fireEvent, one right after the other with nothing awaited between, so
  // the 300 ms search delay can't run out first however slow the machine.
  it("applies a sort picked within 300 ms of typing first, then the search", async () => {
    const spy = vi.spyOn(authApi, "listStudents");
    await render("/admin/users");
    await heading("Users");
    spy.mockClear();

    const box = searchBox();
    const menu = sortMenu();
    const nameAZ = screen.getByRole<HTMLOptionElement>("option", {
      name: "Sort: Name A–Z",
    });
    fireEvent.change(box, { target: { value: "ch" } });
    fireEvent.change(menu, { target: { value: nameAZ.value } });
    await waitForUrl("/admin/users?q=ch&sort=name");

    const sent = spy.mock.calls.map(([options]) => options);
    // The sort goes out first, before any search text, and the search
    // follows with the sort kept.
    expect(sent[0]).toEqual(
      expect.objectContaining({ query: "", sort: "name", direction: "asc" }),
    );
    expect(sent[sent.length - 1]).toEqual(
      expect.objectContaining({ query: "ch", sort: "name", direction: "asc" }),
    );
    await waitForRows(["Chloé Dubois", "Maya Chen", "Noah Fischer"]);
  });

  it("applies a list switched to within 300 ms of typing first, then the search", async () => {
    const spy = vi.spyOn(authApi, "listAdmins");
    await render("/admin/users");
    await heading("Users");

    const box = searchBox();
    const admins = listButton("Admins");
    fireEvent.change(box, { target: { value: "ma" } });
    fireEvent.click(admins);
    await waitForUrl("/admin/users?role=admins&q=ma");

    const sent = spy.mock.calls.map(([options]) => options);
    expect(sent[0]).toEqual(expect.objectContaining({ query: "" }));
    expect(sent[sent.length - 1]).toEqual(
      expect.objectContaining({ query: "ma" }),
    );
    await waitForRows(["Marcus Reid"], "All Admins");
    expect(listButton("Admins")).toHaveAttribute("aria-pressed", "true");
  });
});

// ---- Profiles -----------------------------------------------------------

// A settings panel or list on a profile, by its heading.
const section = (name: string) => screen.getByRole("region", { name });
// The figure under a stat's label ("Tests Taken" → "6").
const statValue = (label: string) =>
  screen.getByText(label, { selector: "dt" }).nextElementSibling;
// Every stat label on the page, in order.
const statLabels = () =>
  Array.from(document.querySelectorAll("dt"))
    .map((dt) => dt.textContent)
    .filter((t) => t !== "Joined" && t !== "Name" && t !== "Email");
// A seeded admin as the logged-in user, so their password checks pass.
async function asAdmin(name: string): Promise<User> {
  const a = await admin(name);
  return {
    id: a.id,
    name: a.name,
    email: a.email,
    role: "admin",
    joinedAt: a.joinedAt,
  };
}
// A promise the test resolves when it chooses, to hold a request open.
function gate() {
  let release = () => {};
  const promise = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { promise, release };
}

describe("profile page", () => {
  it("shows a student's name as the title under a link back to Users, with no line under it", async () => {
    const maya = await student("Maya Chen");
    await render(`/admin/users/${maya.id}`);
    expect(await heading("Maya Chen")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to Users" })).toHaveAttribute(
      "href",
      "/admin/users",
    );
    expect(screen.queryByText(/^Student · /)).not.toBeInTheDocument();
    expect(screen.queryByText(/^Admin · /)).not.toBeInTheDocument();
  });

  it("shows an admin's name as the title with no line under it", async () => {
    const nina = await admin("Nina Ortiz");
    await render(`/admin/users/${nina.id}`);
    expect(await heading("Nina Ortiz")).toBeInTheDocument();
    expect(screen.queryByText(/^Admin · /)).not.toBeInTheDocument();
    expect(screen.queryByText(/^Student · /)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to Users" })).toHaveAttribute(
      "href",
      "/admin/users",
    );
  });

  it("shows a profile for an admin made by createAdmin, with nothing created", async () => {
    vi.setSystemTime(NOW + 1000);
    const made = await authApi.createAdmin("grace@example.com", "pass1234");
    await render(`/admin/users/${made.id}`);
    expect(await heading("grace")).toBeInTheDocument();
    const profile = section("Profile");
    expect(within(profile).getByText("grace@example.com")).toBeInTheDocument();
    expect(within(profile).getByText("December 9, 2026")).toBeInTheDocument();
    for (const label of ["Subjects Created", "Sets Created", "Cards Created"]) {
      expect(statValue(label)).toHaveTextContent(/^0$/);
    }
  });

  it("goes back to the Users list from the back link", async () => {
    const isla = await student("Isla Murray");
    const user = await render(`/admin/users/${isla.id}`);
    expect(await heading("Isla Murray")).toBeInTheDocument();
    expect(
      within(section("Profile")).getByText("September 10, 2026"),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: "Back to Users" }));
    expect(await heading("Users")).toBeInTheDocument();
    expect(url()).toBe("URL /admin/users");
  });

  it("shows a student's updated name and email", async () => {
    const sam = await student("Sam Okafor");
    await authApi.updateProfile(sam.id, "Samuel Okafor", "sam@example.com");
    await render(`/admin/users/${sam.id}`);
    expect(await heading("Samuel Okafor")).toBeInTheDocument();
    expect(within(section("Profile")).getByLabelText("Email")).toHaveValue(
      "sam@example.com",
    );
  });

  it("shows Not Found with a link back to Users for an unknown id, inside the admin layout", async () => {
    const user = await render("/admin/users/user-404");
    expect(await heading("Not Found")).toBeInTheDocument();
    expect(screen.getByText("This user doesn't exist.")).toBeInTheDocument();
    expect(
      screen.getByRole("navigation", { name: "Main" }),
    ).toBeInTheDocument();
    const backLink = screen.getByRole("link", { name: "Back to Users" });
    expect(backLink).toHaveAttribute("href", "/admin/users");

    await user.click(backLink);
    expect(await heading("Users")).toBeInTheDocument();
  });

  it("shows Not Found for an account that was deleted", async () => {
    const maya = await student("Maya Chen");
    await authApi.deleteAccount(maya.id, "password123");
    await render(`/admin/users/${maya.id}`);
    expect(await heading("Not Found")).toBeInTheDocument();
  });
});

describe("admin profile", () => {
  it("shows the subjects, sets and cards the admin has created", async () => {
    const nina = await admin("Nina Ortiz");
    await render(`/admin/users/${nina.id}`);
    await heading("Nina Ortiz");
    expect(statLabels()).toEqual([
      "Subjects Created",
      "Sets Created",
      "Cards Created",
    ]);
    expect(statValue("Subjects Created")).toHaveTextContent(/^3$/);
    expect(statValue("Sets Created")).toHaveTextContent(/^9$/);
    expect(statValue("Cards Created")).toHaveTextContent(/^64$/);
  });

  it("counts content the admin added since, on top of the seeded numbers", async () => {
    const kofi = await admin("Kofi Asante");
    const subject = await contentApi.createSubject(
      { name: "Go", description: "Goroutines." },
      kofi.id,
    );
    await contentApi.createSet(
      subject.id,
      { name: "Channels", description: "Send and receive." },
      kofi.id,
    );
    await contentApi.createCard(
      "javascript",
      "js-scope",
      {
        question: "Q?",
        answer: "A.",
      },
      kofi.id,
    );
    await render(`/admin/users/${kofi.id}`);
    await heading("Kofi Asante");
    expect(statValue("Subjects Created")).toHaveTextContent(/^1$/);
    expect(statValue("Sets Created")).toHaveTextContent(/^3$/);
    expect(statValue("Cards Created")).toHaveTextContent(/^13$/);
  });

  it("shows the name, email and join date read-only in a Profile panel", async () => {
    const nina = await admin("Nina Ortiz");
    await render(`/admin/users/${nina.id}`);
    await heading("Nina Ortiz");
    const profile = section("Profile");
    expect(
      within(profile).getByText(
        "Admins change their own name and email in Account Settings.",
      ),
    ).toBeInTheDocument();
    const pairs = within(profile)
      .getAllByRole("term")
      .map((dt) => [dt.textContent, dt.nextElementSibling?.textContent]);
    expect(pairs).toEqual([
      ["Name", "Nina Ortiz"],
      ["Email", "nina.ortiz@example.com"],
      ["Joined", "August 11, 2026"],
    ]);
    const time = within(profile).getByText("August 11, 2026");
    expect(time.tagName).toBe("TIME");
    expect(time).toHaveAttribute(
      "dateTime",
      new Date(nina.joinedAt).toISOString(),
    );
  });

  it("has no form, fields or account actions for an admin", async () => {
    const nina = await admin("Nina Ortiz");
    await render(`/admin/users/${nina.id}`);
    await heading("Nina Ortiz");
    const main = screen.getByRole("main");
    expect(within(main).queryByRole("textbox")).not.toBeInTheDocument();
    expect(main.querySelector("input, form, dialog")).toBeNull();
    expect(within(main).queryByRole("button")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Password" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Delete Student" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Test History" }),
    ).not.toBeInTheDocument();
  });
});

describe("student profile", () => {
  it("shows the stats, then Test History, Profile, Password and Delete Student, in that order", async () => {
    const jordan = await student("Jordan Patel");
    await render(`/admin/users/${jordan.id}`);
    await heading("Jordan Patel");
    expect(statLabels()).toEqual([
      "Last Active",
      "Tests Taken",
      "Questions Answered",
      "Questions Mastered",
    ]);
    const regions = screen
      .getAllByRole("region")
      .map((r) => r.getAttribute("aria-labelledby"))
      .map((id) => document.getElementById(id ?? "")?.textContent);
    expect(
      regions.filter((name) =>
        ["Test History", "Profile", "Password", "Delete Student"].includes(
          name ?? "",
        ),
      ),
    ).toEqual(["Test History", "Profile", "Password", "Delete Student"]);
    // The stats come before the first section.
    const stats = screen.getByText("Last Active", { selector: "dt" });
    expect(
      stats.compareDocumentPosition(section("Test History")) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  describe("stats", () => {
    it("shows last active, tests taken, questions answered and questions mastered", async () => {
      const sam = await student("Sam Okafor");
      await render(`/admin/users/${sam.id}`);
      await heading("Sam Okafor");
      expect(statValue("Last Active")).toHaveTextContent(/^Yesterday$/);
      expect(statValue("Tests Taken")).toHaveTextContent(/^11$/);
      expect(statValue("Questions Answered")).toHaveTextContent(/^49$/);
      expect(statValue("Questions Mastered")).toHaveTextContent(/^12$/);
    });

    it("agrees with the student's stats from the API", async () => {
      const zara = await student("Zara Ahmed");
      const stats = await authApi.getStudentStatsFor(zara.id);
      await render(`/admin/users/${zara.id}`);
      await heading("Zara Ahmed");
      expect(statValue("Last Active")).toHaveTextContent(/^Today$/);
      expect(statValue("Tests Taken")).toHaveTextContent(
        String(stats.testsTaken),
      );
      expect(statValue("Questions Answered")).toHaveTextContent(
        String(stats.questionsAnswered),
      );
      expect(statValue("Questions Mastered")).toHaveTextContent(
        String(stats.questionsMastered),
      );
    });

    it("says how many days ago, and the date after a month", async () => {
      const tomas = await student("Tomás Silva");
      await render(`/admin/users/${tomas.id}`);
      await heading("Tomás Silva");
      expect(statValue("Last Active")).toHaveTextContent(/^19 days ago$/);
      document.body.innerHTML = "";

      // Sofia Rossi was last active 40 days before December 9.
      const sofia = await student("Sofia Rossi");
      await render(`/admin/users/${sofia.id}`);
      await heading("Sofia Rossi");
      expect(statValue("Last Active")).toHaveTextContent(/^Oct 30, 2026$/);
    });

    it("says Never and zeros for a student who has never been active", async () => {
      const lucas = await student("Lucas Moreau");
      await render(`/admin/users/${lucas.id}`);
      await heading("Lucas Moreau");
      expect(statValue("Last Active")).toHaveTextContent(/^Never$/);
      for (const label of [
        "Tests Taken",
        "Questions Answered",
        "Questions Mastered",
      ]) {
        expect(statValue(label)).toHaveTextContent(/^0$/);
      }
    });

    it("counts study sessions as activity even with no tests", async () => {
      const maya = await student("Maya Chen");
      await render(`/admin/users/${maya.id}`);
      await heading("Maya Chen");
      expect(statValue("Last Active")).toHaveTextContent(/^Today$/);
      expect(statValue("Tests Taken")).toHaveTextContent(/^0$/);
    });

    it("shows no stats for a new signup", async () => {
      const ada = await authApi.signup("Ada", "ada@example.com", "pass1234");
      await render(`/admin/users/${ada.id}`);
      await heading("Ada");
      expect(statValue("Last Active")).toHaveTextContent(/^Never$/);
      expect(statValue("Tests Taken")).toHaveTextContent(/^0$/);
      expect(
        within(section("Test History")).getByText("There are no tests yet."),
      ).toBeInTheDocument();
    });
  });

  describe("Test History", () => {
    const historyTable = () =>
      within(section("Test History")).getByRole("table", {
        name: "Test History",
      });
    const rows = () =>
      within(historyTable())
        .getAllByRole("row")
        .slice(1)
        .map((row) => [
          within(row).getByRole("rowheader").textContent,
          ...within(row)
            .getAllByRole("cell")
            .map((c) => c.textContent),
        ]);

    it("has Taken, Set, Subject and Score columns and no Actions column", async () => {
      const jordan = await student("Jordan Patel");
      await render(`/admin/users/${jordan.id}`);
      await heading("Jordan Patel");
      expect(
        within(historyTable())
          .getAllByRole("columnheader")
          .map((th) => th.textContent),
      ).toEqual(["TAKEN", "SET", "SUBJECT", "SCORE"]);
      expect(
        within(historyTable()).queryByText("Actions"),
      ).not.toBeInTheDocument();
    });

    it("lists the tests newest first with date and time, set, subject and score", async () => {
      const jordan = await student("Jordan Patel");
      await render(`/admin/users/${jordan.id}`);
      await heading("Jordan Patel");
      expect(
        within(section("Test History")).getByText("6 tests"),
      ).toBeInTheDocument();
      const shown = rows();
      expect(shown).toHaveLength(6);
      expect(shown.slice(0, 3)).toEqual([
        ["Dec 9, 202612:00 PM", "Closures", "JavaScript", "70%"],
        [expect.stringMatching(/^Dec 8, 2026/), "Hooks", "React.js", "70%"],
        [expect.stringMatching(/^Dec 8, 2026/), "Event Loop", "Node.js", "75%"],
      ]);
    });

    it("puts the date and time in a time element, the date as the row header", async () => {
      const jordan = await student("Jordan Patel");
      await render(`/admin/users/${jordan.id}`);
      await heading("Jordan Patel");
      const [first] = within(historyTable()).getAllByRole("rowheader");
      const time = first.querySelector("time");
      expect(time).not.toBeNull();
      expect(time).toHaveAttribute("dateTime", new Date(NOW).toISOString());
      expect(within(first).getByText("Dec 9, 2026")).toBeInTheDocument();
      expect(within(first).getByText("12:00 PM")).toBeInTheDocument();
    });

    it("colors each score by its band", async () => {
      const hana = await student("Hana Suzuki");
      await render(`/admin/users/${hana.id}`);
      await heading("Hana Suzuki");
      const scoreCells = within(historyTable())
        .getAllByRole("row")
        .slice(1)
        .map((row) => within(row).getAllByRole("cell")[2]);
      expect(scoreCells.map((c) => c.textContent)).toEqual([
        "48%",
        "48%",
        "50%",
      ]);
      expect(scoreCells[0]).toHaveClass(scoreTone(48).text);
      const zara = await student("Zara Ahmed");
      document.body.innerHTML = "";
      await render(`/admin/users/${zara.id}`);
      await heading("Zara Ahmed");
      const zaraScore = within(
        within(historyTable()).getAllByRole("row")[1],
      ).getAllByRole("cell")[2];
      expect(zaraScore).toHaveTextContent("100%");
      expect(zaraScore).toHaveClass(scoreTone(100).text);
      expect(zaraScore).not.toHaveClass(scoreTone(48).text);
    });

    it("pages ten tests at a time without putting the page in the URL", async () => {
      const zara = await student("Zara Ahmed");
      const page2 = await authApi.listStudentTests(zara.id, 2);
      const user = await render(`/admin/users/${zara.id}`);
      await heading("Zara Ahmed");
      expect(
        within(section("Test History")).getByText("27 tests"),
      ).toBeInTheDocument();
      expect(rows()).toHaveLength(10);
      const nav = screen.getByRole("navigation", {
        name: "Test History pages",
      });

      await user.click(within(nav).getByRole("button", { name: "Page 2" }));
      expect(await screen.findByText("Showing 11 – 20")).toBeInTheDocument();
      await waitFor(() =>
        expect(rows().map((r) => r[1])).toEqual(
          page2.items.map((t) => t.setName),
        ),
      );
      expect(url()).toBe(`URL /admin/users/${zara.id}`);

      await user.click(within(nav).getByRole("button", { name: "Page 3" }));
      expect(await screen.findByText("Showing 21 – 27")).toBeInTheDocument();
      expect(rows()).toHaveLength(7);
      expect(url()).toBe(`URL /admin/users/${zara.id}`);
    });

    it("shows no page buttons when every test fits on one page", async () => {
      const jordan = await student("Jordan Patel");
      await render(`/admin/users/${jordan.id}`);
      await heading("Jordan Patel");
      expect(
        screen.queryByRole("navigation", { name: "Test History pages" }),
      ).not.toBeInTheDocument();
    });

    it("says there are no tests yet instead of an empty table", async () => {
      const maya = await student("Maya Chen");
      await render(`/admin/users/${maya.id}`);
      await heading("Maya Chen");
      const history = section("Test History");
      expect(
        within(history).getByText("There are no tests yet."),
      ).toBeInTheDocument();
      expect(within(history).queryByRole("table")).not.toBeInTheDocument();
      expect(within(history).getByText("0 tests")).toBeInTheDocument();
    });
  });

  describe("Profile", () => {
    const nameField = () => within(section("Profile")).getByLabelText("Name");
    const emailField = () => within(section("Profile")).getByLabelText("Email");
    const saveButton = () =>
      within(section("Profile")).getByRole("button", { name: "Save changes" });
    const status = () => within(section("Profile")).getByRole("status");

    async function openSam() {
      const sam = await student("Sam Okafor");
      const user = await render(`/admin/users/${sam.id}`);
      await heading("Sam Okafor");
      return { sam, user };
    }

    it("starts with the student's name and email, with autofill off", async () => {
      await openSam();
      expect(nameField()).toHaveValue("Sam Okafor");
      expect(emailField()).toHaveValue("sam.okafor@example.com");
      expect(nameField()).toHaveAttribute("autoComplete", "off");
      expect(emailField()).toHaveAttribute("autoComplete", "off");
    });

    it("shows the join date at the bottom, read-only, in a time element", async () => {
      const maya = await student("Maya Chen");
      await render(`/admin/users/${maya.id}`);
      await heading("Maya Chen");
      const profile = section("Profile");
      const term = within(profile).getByRole("term");
      expect(term).toHaveTextContent("Joined");
      const time = within(profile).getByText("December 7, 2026");
      expect(time.tagName).toBe("TIME");
      expect(time).toHaveAttribute(
        "dateTime",
        new Date(maya.joinedAt).toISOString(),
      );
      // Below the form, not inside it.
      const form = profile.querySelector("form") as HTMLElement;
      expect(form.contains(time)).toBe(false);
      expect(
        form.compareDocumentPosition(time) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it("saves a new name and email, says Saved. and updates the title", async () => {
      const { sam, user } = await openSam();
      await user.clear(nameField());
      await user.type(nameField(), "Samuel Okafor");
      await user.clear(emailField());
      await user.type(emailField(), "samuel@example.com");
      await user.click(saveButton());

      expect(await heading("Samuel Okafor")).toBeInTheDocument();
      expect(status()).toHaveTextContent("Saved.");
      expect(await authApi.getUser(sam.id)).toMatchObject({
        name: "Samuel Okafor",
        email: "samuel@example.com",
      });
      expect(nameField()).toHaveValue("Samuel Okafor");
      expect(emailField()).toHaveValue("samuel@example.com");
    });

    it("shows the new name in the Users list afterwards", async () => {
      const { user } = await openSam();
      await user.clear(nameField());
      await user.type(nameField(), "Samuel Okafor");
      await user.click(saveButton());
      await heading("Samuel Okafor");

      await user.click(screen.getByRole("link", { name: "Back to Users" }));
      await heading("Users");
      expect(rowNames()).toContain("Samuel Okafor");
      expect(rowNames()).not.toContain("Sam Okafor");
    });

    it("clears Saved. once a field changes", async () => {
      const { user } = await openSam();
      await user.click(saveButton());
      await waitFor(() => expect(status()).toHaveTextContent("Saved."));
      await user.type(nameField(), "!");
      expect(status()).toHaveTextContent("");
    });

    it("shows an email another account uses under the Email field", async () => {
      const { sam, user } = await openSam();
      await user.clear(emailField());
      await user.type(emailField(), "Nina.Ortiz@example.com");
      await user.click(saveButton());

      await waitFor(() =>
        expect(emailField()).toHaveAccessibleDescription(
          "An account with this email already exists.",
        ),
      );
      expect(emailField()).toHaveAttribute("aria-invalid", "true");
      expect(emailField()).toHaveFocus();
      expect(status()).not.toHaveTextContent("Saved.");
      expect(await authApi.getUser(sam.id)).toMatchObject({
        email: "sam.okafor@example.com",
      });
      expect(await heading("Sam Okafor")).toBeInTheDocument();
    });

    it("checks the fields on submit like Account Settings", async () => {
      const { sam, user } = await openSam();
      const spy = vi.spyOn(authApi, "updateStudent");
      await user.clear(nameField());
      await user.clear(emailField());
      await user.type(emailField(), "not-an-email");
      await user.click(saveButton());

      // The admin is naming the student, not themselves.
      expect(nameField()).toHaveAccessibleDescription("Enter a name.");
      expect(emailField()).toHaveAccessibleDescription(
        "Enter a valid email address, like name@example.com.",
      );
      expect(nameField()).toHaveFocus();
      expect(spy).not.toHaveBeenCalled();

      await user.clear(emailField());
      await user.type(nameField(), "Sam");
      await user.click(saveButton());
      expect(emailField()).toHaveAccessibleDescription(
        "Enter an email address.",
      );
      expect(nameField()).not.toHaveAttribute("aria-invalid");
      expect(spy).not.toHaveBeenCalled();
      expect(await authApi.getUser(sam.id)).toMatchObject({
        name: "Sam Okafor",
      });
    });

    it("reads Saving… while saving and ignores a second submit", async () => {
      const wait = gate();
      const real = authApi.updateStudent;
      const spy = vi
        .spyOn(authApi, "updateStudent")
        .mockImplementation(async (id, name, email) => {
          await wait.promise;
          return real(id, name, email);
        });
      const { user } = await openSam();
      await user.click(saveButton());

      const busy = await within(section("Profile")).findByRole("button", {
        name: "Saving…",
      });
      expect(busy).toHaveAttribute("aria-disabled", "true");
      await user.click(busy);
      expect(spy).toHaveBeenCalledTimes(1);

      await act(async () => wait.release());
      await waitFor(() => expect(status()).toHaveTextContent("Saved."));
      expect(saveButton()).toBeInTheDocument();
    });

    it("shows a student deleted meanwhile as an alert", async () => {
      const { sam, user } = await openSam();
      const nina = await admin("Nina Ortiz");
      await authApi.deleteStudent(nina.id, "password123", sam.id);
      await user.click(saveButton());
      expect(
        await within(section("Profile")).findByRole("alert"),
      ).toHaveTextContent("This student no longer exists.");
    });
  });

  describe("Password", () => {
    const newField = () =>
      within(section("Password")).getByLabelText("New password");
    const confirmField = () =>
      within(section("Password")).getByLabelText("Confirm new password");
    const changeButton = () =>
      within(section("Password")).getByRole("button", {
        name: "Change password",
      });
    const status = () => within(section("Password")).getByRole("status");

    async function openSam() {
      const sam = await student("Sam Okafor");
      const user = await render(`/admin/users/${sam.id}`);
      await heading("Sam Okafor");
      return { sam, user };
    }

    it("asks for a new password and its confirmation, with no current password", async () => {
      await openSam();
      const password = section("Password");
      expect(
        within(password).getByText("Set a new password for this student."),
      ).toBeInTheDocument();
      expect(newField()).toHaveValue("");
      expect(newField()).toHaveAttribute("type", "password");
      expect(newField()).toHaveAccessibleDescription("At least 8 characters.");
      expect(confirmField()).toHaveValue("");
      expect(
        within(password).queryByLabelText(/current password/i),
      ).not.toBeInTheDocument();
      expect(
        within(password).getByRole("button", { name: "Show new password" }),
      ).toBeInTheDocument();
    });

    it("has no Send reset link button or dialog", async () => {
      await openSam();
      expect(
        screen.queryByRole("button", { name: "Send reset link" }),
      ).not.toBeInTheDocument();
      expect(
        within(section("Password")).queryByRole("dialog", { hidden: true }),
      ).not.toBeInTheDocument();
    });

    it("changes the password, says Password changed. and empties both fields", async () => {
      const { sam, user } = await openSam();
      await user.type(newField(), "fresh-pass-1");
      await user.type(confirmField(), "fresh-pass-1");
      await user.click(changeButton());

      await waitFor(() =>
        expect(status()).toHaveTextContent("Password changed."),
      );
      expect(newField()).toHaveValue("");
      expect(confirmField()).toHaveValue("");
      expect(
        (await authApi.login("sam.okafor@example.com", "fresh-pass-1")).id,
      ).toBe(sam.id);
      await expect(
        authApi.login("sam.okafor@example.com", "password123"),
      ).rejects.toThrow("Incorrect email or password.");
    });

    it("shows the Account Settings messages on submit and changes nothing", async () => {
      const { user } = await openSam();
      const spy = vi.spyOn(authApi, "setStudentPassword");

      await user.click(changeButton());
      expect(newField()).toHaveAccessibleDescription(
        expect.stringContaining("Enter a password."),
      );
      // It's the student's password, not the admin's.
      expect(confirmField()).toHaveAccessibleDescription(
        "Confirm the password.",
      );
      expect(newField()).toHaveFocus();

      await user.type(newField(), "short");
      await user.type(confirmField(), "short");
      await user.click(changeButton());
      expect(newField()).toHaveAccessibleDescription(
        expect.stringContaining("Use at least 8 characters."),
      );

      await user.clear(newField());
      await user.type(newField(), "long-enough-1");
      await user.click(changeButton());
      expect(newField()).not.toHaveAttribute("aria-invalid");
      expect(confirmField()).toHaveAccessibleDescription(
        "Passwords don't match.",
      );
      expect(confirmField()).toHaveFocus();
      expect(spy).not.toHaveBeenCalled();
      expect(status()).toHaveTextContent("");
    });

    it("accepts exactly 8 characters", async () => {
      const { sam, user } = await openSam();
      await user.type(newField(), "12345678");
      await user.type(confirmField(), "12345678");
      await user.click(changeButton());
      await waitFor(() =>
        expect(status()).toHaveTextContent("Password changed."),
      );
      expect(
        (await authApi.login("sam.okafor@example.com", "12345678")).id,
      ).toBe(sam.id);
    });

    it("reads Saving… while saving and ignores a second submit", async () => {
      const wait = gate();
      const real = authApi.setStudentPassword;
      const spy = vi
        .spyOn(authApi, "setStudentPassword")
        .mockImplementation(async (id, password) => {
          await wait.promise;
          return real(id, password);
        });
      const { sam, user } = await openSam();
      await user.type(newField(), "fresh-pass-1");
      await user.type(confirmField(), "fresh-pass-1");
      await user.click(changeButton());

      const busy = await within(section("Password")).findByRole("button", {
        name: "Saving…",
      });
      expect(busy).toHaveAttribute("aria-disabled", "true");
      await user.click(busy);
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy).toHaveBeenCalledWith(sam.id, "fresh-pass-1");

      await act(async () => wait.release());
      await waitFor(() =>
        expect(status()).toHaveTextContent("Password changed."),
      );
    });

    it("shows a student deleted meanwhile as an alert, keeping the fields", async () => {
      const { sam, user } = await openSam();
      const nina = await admin("Nina Ortiz");
      await authApi.deleteStudent(nina.id, "password123", sam.id);
      await user.type(newField(), "fresh-pass-1");
      await user.type(confirmField(), "fresh-pass-1");
      await user.click(changeButton());
      expect(
        await within(section("Password")).findByRole("alert"),
      ).toHaveTextContent("This student no longer exists.");
      expect(newField()).toHaveValue("fresh-pass-1");
      expect(status()).toHaveTextContent("");
    });
  });

  describe("Delete Student", () => {
    const dialog = () =>
      within(section("Delete Student")).getByRole("dialog", { hidden: true });
    const passwordField = () =>
      within(dialog()).getByLabelText("Your password");
    const confirmButton = () =>
      within(dialog()).getByRole("button", { name: "Delete student" });

    async function openJordan(as = "Nina Ortiz") {
      const jordan = await student("Jordan Patel");
      const user = await render(`/admin/users/${jordan.id}`, await asAdmin(as));
      await heading("Jordan Patel");
      return { jordan, user };
    }
    async function openDialog(user: UserEvents) {
      await user.click(
        within(section("Delete Student")).getByRole("button", {
          name: "Delete student",
        }),
      );
    }

    it("is a danger section explaining what is lost, with a closed dialog", async () => {
      await openJordan();
      const panel = section("Delete Student");
      expect(panel).toHaveTextContent(
        /test history, scores and study activity/,
      );
      expect(dialog()).not.toHaveAttribute("open");
    });

    it("opens a dialog named after the student, asking for your password", async () => {
      const { user } = await openJordan();
      await openDialog(user);
      expect(dialog()).toHaveAttribute("open");
      expect(dialog()).toHaveAccessibleName("Delete Jordan Patel?");
      expect(dialog()).toHaveAccessibleDescription(
        /account, test history, scores and study activity/,
      );
      expect(passwordField()).toHaveValue("");
      expect(passwordField()).toHaveAttribute("type", "password");
    });

    it("closes on Cancel without deleting", async () => {
      const { jordan, user } = await openJordan();
      const spy = vi.spyOn(authApi, "deleteStudent");
      await openDialog(user);
      await user.click(
        within(dialog()).getByRole("button", { name: "Cancel" }),
      );
      expect(dialog()).not.toHaveAttribute("open");
      expect(spy).not.toHaveBeenCalled();
      expect(await authApi.getUser(jordan.id)).not.toBeNull();
    });

    it("asks for a password when it's left empty", async () => {
      const { jordan, user } = await openJordan();
      const spy = vi.spyOn(authApi, "deleteStudent");
      await openDialog(user);
      await user.click(confirmButton());
      expect(passwordField()).toHaveAccessibleDescription(
        "Enter your password.",
      );
      expect(passwordField()).toHaveFocus();
      expect(spy).not.toHaveBeenCalled();
      expect(await authApi.getUser(jordan.id)).not.toBeNull();
    });

    it("shows a wrong password under the field and keeps the student", async () => {
      const { jordan, user } = await openJordan();
      await openDialog(user);
      await user.type(passwordField(), "wrong-pass");
      await user.click(confirmButton());
      await waitFor(() =>
        expect(passwordField()).toHaveAccessibleDescription(
          "That password is incorrect.",
        ),
      );
      expect(passwordField()).toHaveAttribute("aria-invalid", "true");
      expect(dialog()).toHaveAttribute("open");
      expect(url()).toBe(`URL /admin/users/${jordan.id}`);
      expect(await authApi.getUser(jordan.id)).not.toBeNull();
    });

    it("rejects the student's password: it checks the logged-in admin's", async () => {
      const { jordan, user } = await openJordan();
      await authApi.setStudentPassword(jordan.id, "jordans-pass");
      await openDialog(user);
      await user.type(passwordField(), "jordans-pass");
      await user.click(confirmButton());
      await waitFor(() =>
        expect(passwordField()).toHaveAccessibleDescription(
          "That password is incorrect.",
        ),
      );
      expect(await authApi.getUser(jordan.id)).not.toBeNull();
    });

    it("deletes with the admin's password, then shows Users with the notice and without the student", async () => {
      const { jordan, user } = await openJordan();
      const nina = await admin("Nina Ortiz");
      const spy = vi.spyOn(authApi, "deleteStudent");
      await openDialog(user);
      await user.type(passwordField(), "password123");
      await user.click(confirmButton());

      expect(await heading("Users")).toBeInTheDocument();
      expect(url()).toBe("URL /admin/users");
      expect(spy).toHaveBeenCalledWith(nina.id, "password123", jordan.id);
      expect(screen.getByRole("status")).toHaveTextContent(
        "Deleted Jordan Patel.",
      );
      expect(screen.getByText("24 students")).toBeInTheDocument();
      expect(rowNames()).not.toContain("Jordan Patel");
      expect(await authApi.getUser(jordan.id)).toBeNull();
    });

    it("works for another admin with their own password", async () => {
      const { jordan, user } = await openJordan("Kofi Asante");
      await openDialog(user);
      await user.type(passwordField(), "password123");
      await user.click(confirmButton());
      expect(await heading("Users")).toBeInTheDocument();
      expect(await authApi.getUser(jordan.id)).toBeNull();
    });

    it("gives the deleted student's profile URL Not Found on Back", async () => {
      const { user } = await openJordan();
      await openDialog(user);
      await user.type(passwordField(), "password123");
      await user.click(confirmButton());
      await heading("Users");

      await back(user);
      expect(await heading("Not Found")).toBeInTheDocument();
      expect(screen.getByText("This user doesn't exist.")).toBeInTheDocument();
    });

    it("reads Deleting… while deleting and ignores a second submit", async () => {
      const wait = gate();
      const real = authApi.deleteStudent;
      const spy = vi
        .spyOn(authApi, "deleteStudent")
        .mockImplementation(async (adminId, password, id) => {
          await wait.promise;
          return real(adminId, password, id);
        });
      const { user } = await openJordan();
      await openDialog(user);
      await user.type(passwordField(), "password123");
      await user.click(confirmButton());

      const busy = await within(dialog()).findByRole("button", {
        name: "Deleting…",
      });
      expect(busy).toHaveAttribute("aria-disabled", "true");
      await user.click(busy);
      expect(spy).toHaveBeenCalledTimes(1);

      await act(async () => wait.release());
      expect(await heading("Users")).toBeInTheDocument();
    });

    describe("reopening after closing without deleting", () => {
      async function reopen(user: UserEvents) {
        expect(dialog()).not.toHaveAttribute("open");
        await openDialog(user);
        expect(dialog()).toHaveAttribute("open");
      }
      function expectClean() {
        expect(passwordField()).toHaveValue("");
        expect(passwordField()).not.toHaveAttribute("aria-invalid");
        expect(passwordField()).not.toHaveAccessibleDescription(
          /That password is incorrect|Enter your password/,
        );
        expect(within(dialog()).queryByRole("alert")).not.toBeInTheDocument();
      }

      it("starts with an empty password after Cancel", async () => {
        const { jordan, user } = await openJordan();
        await openDialog(user);
        await user.type(passwordField(), "half-typed");
        await user.click(
          within(dialog()).getByRole("button", { name: "Cancel" }),
        );
        await reopen(user);
        expectClean();
        expect(await authApi.getUser(jordan.id)).not.toBeNull();
      });

      it("drops That password is incorrect. after Cancel", async () => {
        const { user } = await openJordan();
        await openDialog(user);
        await user.type(passwordField(), "wrong-pass");
        await user.click(confirmButton());
        await waitFor(() =>
          expect(passwordField()).toHaveAccessibleDescription(
            "That password is incorrect.",
          ),
        );
        await user.click(
          within(dialog()).getByRole("button", { name: "Cancel" }),
        );
        await reopen(user);
        expectClean();
      });

      it("drops Enter your password. after Esc", async () => {
        const { user } = await openJordan();
        await openDialog(user);
        await user.click(confirmButton());
        expect(passwordField()).toHaveAccessibleDescription(
          "Enter your password.",
        );
        // Esc in a browser fires "cancel", then closes the dialog, which
        // fires "close". jsdom has neither, so do the same by hand.
        const el = dialog() as HTMLDialogElement;
        fireEvent(el, new Event("cancel", { cancelable: true }));
        act(() => el.close());
        await reopen(user);
        expectClean();
      });

      it("drops the typed password after a backdrop click", async () => {
        const { user } = await openJordan();
        await openDialog(user);
        await user.type(passwordField(), "half-typed");
        // A click whose target is the <dialog> itself is on the backdrop.
        await user.click(dialog());
        await reopen(user);
        expectClean();
      });

      it("keeps the password while the dialog stays open", async () => {
        const { user } = await openJordan();
        await openDialog(user);
        await user.type(passwordField(), "half-typed");
        // A click inside the content isn't the backdrop.
        await user.click(
          within(dialog()).getByRole("heading", {
            name: "Delete Jordan Patel?",
          }),
        );
        expect(dialog()).toHaveAttribute("open");
        expect(passwordField()).toHaveValue("half-typed");
      });

      it("drops a form alert after Cancel", async () => {
        const { user } = await openJordan();
        vi.spyOn(authApi, "deleteStudent").mockRejectedValue(
          new authApi.AuthError("This student no longer exists."),
        );
        await openDialog(user);
        await user.type(passwordField(), "password123");
        await user.click(confirmButton());
        expect(await within(dialog()).findByRole("alert")).toHaveTextContent(
          "This student no longer exists.",
        );
        await user.click(
          within(dialog()).getByRole("button", { name: "Cancel" }),
        );
        await reopen(user);
        expectClean();
      });

      it("still deletes after a wrong try, Cancel and reopening", async () => {
        const { jordan, user } = await openJordan();
        await openDialog(user);
        await user.type(passwordField(), "wrong-pass");
        await user.click(confirmButton());
        await within(dialog()).findByText("That password is incorrect.");
        await user.click(
          within(dialog()).getByRole("button", { name: "Cancel" }),
        );
        await reopen(user);
        await user.type(passwordField(), "password123");
        await user.click(confirmButton());
        expect(await heading("Users")).toBeInTheDocument();
        expect(await authApi.getUser(jordan.id)).toBeNull();
      });
    });
  });
});

describe("Users page notices", () => {
  it("has no notice on a plain visit", async () => {
    await render("/admin/users");
    await heading("Users");
    expect(screen.getByRole("status")).toHaveTextContent("");
  });
});
