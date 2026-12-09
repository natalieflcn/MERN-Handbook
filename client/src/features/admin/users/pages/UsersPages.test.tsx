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
import * as authApi from "../../../auth/authApi";
import * as contentApi from "../../../content/contentApi";
import { scoreTone } from "../../../../components/ui/scoreTone";
import { SEARCH_DELAY_MS } from "../components/UsersToolbar";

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
      ["Hana Suzuki", 47],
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
      name: "View Profile of Maya Chen",
    });
    expect(link).toHaveAttribute("href", `/admin/users/${maya.id}`);
    expect(link).toHaveTextContent("View Profile");
    expect(
      within(table()).getAllByRole("link", { name: /^View Profile of / }),
    ).toHaveLength(10);
  });

  it("opens a student's profile from View Profile or their name", async () => {
    const user = await render("/admin/users");
    await heading("Users");
    const jordan = await student("Jordan Patel");
    await user.click(
      screen.getByRole("link", { name: "View Profile of Jordan Patel" }),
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
    expect(cellsOf("Tomás Silva")[1]).toHaveTextContent("36%");
    expect(cellsOf("Tomás Silva")[1]).toHaveClass(scoreTone(36).text);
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
      name: "View Profile of Nina Ortiz",
    });
    expect(view).toHaveAttribute("href", `/admin/users/${nina.id}`);
    expect(view).toHaveTextContent("View Profile");
  });

  it("opens an admin's profile from View Profile", async () => {
    const user = await render("/admin/users?role=admins");
    await heading("Users");
    const kofi = await admin("Kofi Asante");
    await user.click(
      screen.getByRole("link", { name: "View Profile of Kofi Asante" }),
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
      screen.getByRole("link", { name: "View Profile of Kofi Asante" }),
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

describe("profile page", () => {
  it("shows a student's name, role, email and join date under a link back to Users", async () => {
    const maya = await student("Maya Chen");
    await render(`/admin/users/${maya.id}`);
    expect(await heading("Maya Chen")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to Users" })).toHaveAttribute(
      "href",
      "/admin/users",
    );

    const line = screen.getByText(/^Student · /);
    expect(line).toHaveTextContent(
      "Student · maya.chen@example.com · Joined December 7, 2026",
    );
    const time = within(line).getByText("December 7, 2026");
    expect(time.tagName).toBe("TIME");
    expect(time).toHaveAttribute(
      "dateTime",
      new Date(maya.joinedAt).toISOString(),
    );
  });

  it("shows an admin's name, role, email and join date", async () => {
    const nina = await admin("Nina Ortiz");
    await render(`/admin/users/${nina.id}`);
    expect(await heading("Nina Ortiz")).toBeInTheDocument();
    expect(screen.getByText(/^Admin · /)).toHaveTextContent(
      "Admin · nina.ortiz@example.com · Joined August 11, 2026",
    );
    expect(screen.queryByText(/^Student · /)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to Users" })).toHaveAttribute(
      "href",
      "/admin/users",
    );
  });

  it("shows a profile for an admin made by createAdmin", async () => {
    vi.setSystemTime(NOW + 1000);
    const made = await authApi.createAdmin("grace@example.com", "pass1234");
    await render(`/admin/users/${made.id}`);
    expect(await heading("grace")).toBeInTheDocument();
    expect(screen.getByText(/^Admin · /)).toHaveTextContent(
      "Admin · grace@example.com · Joined December 9, 2026",
    );
  });

  it("goes back to the Users list from the back link", async () => {
    const isla = await student("Isla Murray");
    const user = await render(`/admin/users/${isla.id}`);
    expect(await heading("Isla Murray")).toBeInTheDocument();
    expect(screen.getByText(/^Student · /)).toHaveTextContent(
      "Joined September 10, 2026",
    );

    await user.click(screen.getByRole("link", { name: "Back to Users" }));
    expect(await heading("Users")).toBeInTheDocument();
    expect(url()).toBe("URL /admin/users");
  });

  it("shows a student's updated name and email", async () => {
    const sam = await student("Sam Okafor");
    await authApi.updateProfile(sam.id, "Samuel Okafor", "sam@example.com");
    await render(`/admin/users/${sam.id}`);
    expect(await heading("Samuel Okafor")).toBeInTheDocument();
    expect(
      screen.getByText(/^Student · sam@example\.com · Joined/),
    ).toBeInTheDocument();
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
