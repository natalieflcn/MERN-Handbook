import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, screen, within } from "@testing-library/react";
import { Outlet, useLocation, type RouteObject } from "react-router";
import { STUDENT, renderRoutes } from "../../../../test/renderWithProviders";
import type { User } from "../../../auth/AuthContext";
import * as authApi from "../../../auth/mockUsersApi";
import * as contentApi from "../../../content/contentApi";
import AdminLayout from "../../../../components/layouts/AdminLayout";
import RouteError from "../../../../router/RouteError";
import { RequireRole } from "../../../../router/guards";
import AdminRoutes from "../../../../router/AdminRoutes";
import { adminDashboardLoader, type AdminDashboardData } from "../loader";

// The admin group as AppRouter builds it (guard, AdminLayout, a pathless
// RouteError boundary) with the real AdminRoutes and loader, like
// ContentPages.test.tsx, plus a probe that prints the current URL.

// An admin who isn't one of authApi's accounts (renderRoutes takes any
// user), so they have no cards of their own.
const ADMIN: User = {
  id: "a1",
  name: "Test Admin",
  email: "admin@example.com",
  role: "admin",
  joinedAt: new Date(2026, 10, 2).getTime(),
};

function UrlProbe() {
  const { pathname, search } = useLocation();
  return (
    <>
      <pre>{`URL ${pathname}${search}`}</pre>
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

// Noon on December 9, 2026, local time. Only Date is faked: the loader,
// the dummy data and the seeded accounts read the time through it.
const NOW = new Date(2026, 11, 9, 12).getTime();

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
  authApi.resetMockAccounts();
  authApi.seedMockUsers();
  contentApi.resetMockContent();
});

afterEach(() => {
  vi.useRealTimers();
  authApi.resetMockAccounts();
  authApi.seedMockUsers();
  contentApi.resetMockContent();
});

const render = (route = "/admin/dashboard", user: User | null = ADMIN) =>
  renderRoutes(routes, { route, user });

// A seeded admin from authApi, logged in as themselves.
async function seededAdmin(name: string): Promise<User> {
  const { items } = await authApi.listAdmins({
    query: name,
    sort: "joined",
    direction: "desc",
    page: 1,
  });
  const { id, email, joinedAt } = items[0];
  return { id, name, email, joinedAt, role: "admin" };
}

const url = () => screen.getByText(/^URL /).textContent;
const section = (name: string) => screen.getByRole("region", { name });
const rowNames = (name: string) =>
  within(section(name))
    .getAllByRole("rowheader")
    .map((h) => h.textContent);
const cardsTile = () =>
  screen.getByRole("heading", { name: "Cards Created" }).closest("section")!;
const cardStats = () =>
  within(cardsTile())
    .getAllByRole("definition")
    .map((d) => d.textContent);

const STUDY = "Study Session Activity";
const TESTS = "Test Taking Activity";
const TABLES = [
  "Newest Students",
  "Most Active Students",
  "Popular Sets",
  "Struggling Sets",
  "Most Missed Questions",
  "Cards Created by Admins",
];

// Every non-future day's count in a calendar.
const total = (activity: AdminDashboardData["study"]) =>
  activity.weeks
    .reduce((all, week) => all.concat(week), [])
    .filter((d) => !d.future)
    .reduce((sum, d) => sum + d.count, 0);

describe("admin dashboard page", () => {
  it("is titled Dashboard", async () => {
    await render();
    expect(
      await screen.findByRole("heading", { level: 1, name: "Dashboard" }),
    ).toBeInTheDocument();
  });

  it("opens from /admin", async () => {
    await render("/admin");
    expect(
      await screen.findByRole("heading", { level: 1, name: "Dashboard" }),
    ).toBeInTheDocument();
    expect(url()).toBe("URL /admin/dashboard");
  });

  it("shows the platform numbers from the loader in the summary tiles", async () => {
    const { overview } = await adminDashboardLoader();
    await render();
    const averageTile = screen.getByRole("heading", {
      name: "Platform Average",
    }).parentElement!.parentElement!;
    expect(averageTile).toHaveTextContent(`${overview.platformAverage}%`);
    expect(
      screen.getByRole("heading", { name: "Students" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Activity" }),
    ).toBeInTheDocument();
    // 4127 in the dummy data.
    expect(screen.getByText("4,127")).toBeInTheDocument();
    // 64 + 41 + 27 + 12 + 5 + 0 by the seeded admins.
    expect(overview.cardsCreated).toBe(149);
    expect(cardStats()[1]).toBe("149");
  });

  it("shows 0 By You for an admin who isn't one of the seeded accounts", async () => {
    await render();
    expect(cardStats()).toEqual(["0", "149"]);
  });

  it("shows a seeded admin their own cards By You", async () => {
    await render("/admin/dashboard", await seededAdmin("Nina Ortiz"));
    expect(cardStats()).toEqual(["64", "149"]);
  });

  it("shows 0 By You for a seeded admin with no cards", async () => {
    await render("/admin/dashboard", await seededAdmin("Daniel Park"));
    expect(cardStats()).toEqual(["0", "149"]);
  });

  it("counts a card the admin just added in By You and In Total", async () => {
    const nina = await seededAdmin("Nina Ortiz");
    await contentApi.createCard(
      "javascript",
      "js-scope",
      { question: "Q?", answer: "A." },
      nina.id,
    );
    await render("/admin/dashboard", nina);
    expect(cardStats()).toEqual(["65", "150"]);
  });

  it("shows the study and test calendars, then the six tables, in order", async () => {
    await render();
    // Each region is named by its first heading.
    const names = screen
      .getAllByRole("region")
      .map((r) => within(r).getAllByRole("heading")[0].textContent);
    expect(names).toEqual([STUDY, TESTS, ...TABLES]);
  });

  it("has no Most Improved table", async () => {
    await render();
    expect(
      screen.queryByRole("region", { name: "Most Improved" }),
    ).not.toBeInTheDocument();
  });

  it("puts each calendar's total under its grid, with no streaks", async () => {
    const { study, tests } = await adminDashboardLoader();
    await render();
    expect(within(section(STUDY)).getByText(/in 26 weeks/)).toHaveTextContent(
      `${total(study).toLocaleString("en-US")} study sessions in 26 weeks`,
    );
    expect(within(section(TESTS)).getByText(/in 26 weeks/)).toHaveTextContent(
      `${total(tests).toLocaleString("en-US")} tests taken in 26 weeks`,
    );
    expect(screen.queryByText(/Streak/)).not.toBeInTheDocument();
  });

  it("shades the calendars two sessions to a level", async () => {
    const { study } = await adminDashboardLoader();
    await render();
    // A past day with exactly 2 study sessions is the first green; 1 per
    // level would make it the second.
    const day = study.weeks
      .reduce((all, week) => all.concat(week), [])
      .find((d) => !d.future && d.count === 2);
    expect(day).toBeDefined();
    const [y, m, d] = day!.date.split("-").map(Number);
    const label = new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(new Date(y, m - 1, d));
    const cell = within(section(STUDY)).getByTitle(
      `2 study sessions · ${label}`,
    );
    expect(cell).toHaveClass("bg-green-200");
  });

  it("fills each table with the loader's rows", async () => {
    const data = await adminDashboardLoader();
    await render();
    expect(rowNames("Newest Students")).toEqual(
      data.newestStudents.map((s) => s.name),
    );
    expect(rowNames("Most Active Students")).toEqual(
      data.mostActive.map((s) => s.name),
    );
    expect(rowNames("Popular Sets")).toEqual(
      data.popularSets.map((s) => s.name),
    );
    expect(rowNames("Struggling Sets")).toEqual(
      data.strugglingSets.map((s) => s.name),
    );
    expect(rowNames("Most Missed Questions")).toEqual(
      data.mostMissed.map((c) => c.question),
    );
    expect(rowNames("Cards Created by Admins")).toEqual(
      data.cardsByAdmin.map((a) => a.name),
    );
    expect(
      within(section("Newest Students")).getByText("10 students"),
    ).toBeInTheDocument();
    expect(
      within(section("Popular Sets")).getByText("7 sets"),
    ).toBeInTheDocument();
    expect(
      within(section("Cards Created by Admins")).getByText("6 admins"),
    ).toBeInTheDocument();
  });

  it("shows the seeded people and content", async () => {
    await render();
    const [maya] = within(section("Newest Students"))
      .getAllByRole("row")
      .slice(1);
    expect(within(maya).getByRole("rowheader")).toHaveTextContent("Maya Chen");
    expect(maya).toHaveTextContent("maya.chen@example.com");
    expect(maya).toHaveTextContent("December 7, 2026");
    expect(rowNames("Cards Created by Admins")).toEqual([
      "Nina Ortiz",
      "Marcus Reid",
      "Elena Petrova",
      "Kofi Asante",
      "Ruth Abernathy",
      "Daniel Park",
    ]);
    const [top] = within(section("Most Missed Questions"))
      .getAllByRole("row")
      .slice(1);
    expect(within(top).getByText("63%")).toBeInTheDocument();
    expect(within(top).getByText("29 of 46")).toBeInTheDocument();
  });

  it("links each student to their profile, by name and by View Profile", async () => {
    await render();
    const real = (
      await authApi.listStudents({
        query: "Maya Chen",
        sort: "joined",
        direction: "desc",
        page: 1,
      })
    ).items[0];
    const newest = section("Newest Students");
    expect(
      within(newest).getByRole("link", { name: "Maya Chen" }),
    ).toHaveAttribute("href", `/admin/users/${real.id}`);
    expect(
      within(newest).getByRole("link", { name: "View profile of Maya Chen" }),
    ).toHaveAttribute("href", `/admin/users/${real.id}`);
    expect(
      within(section("Most Active Students")).getAllByRole("link", {
        name: /^View profile of /,
      }),
    ).toHaveLength(10);
  });

  it("opens a student's profile from View Profile", async () => {
    await render();
    const link = within(section("Newest Students")).getByRole("link", {
      name: "View profile of Maya Chen",
    });
    // In act, so React renders the profile right away. Otherwise it renders
    // in small slices between findByText's checks, and each check of this
    // big page is slow enough to starve it.
    await act(async () => link.click());
    expect(
      await screen.findByText(/^URL \/admin\/users\/user-/),
    ).toBeInTheDocument();
  });

  it("links each admin to their profile, without a View Profile link", async () => {
    const nina = await seededAdmin("Nina Ortiz");
    await render();
    const admins = section("Cards Created by Admins");
    expect(
      within(admins).getByRole("link", { name: "Nina Ortiz" }),
    ).toHaveAttribute("href", `/admin/users/${nina.id}`);
    expect(
      within(admins).queryByRole("link", { name: /View profile/i }),
    ).not.toBeInTheDocument();
  });

  it("links sets and subjects to their admin content pages", async () => {
    await render();
    const popular = section("Popular Sets");
    expect(
      within(popular).getByRole("link", { name: "Hooks" }),
    ).toHaveAttribute("href", "/admin/content/react/react-hooks");
    expect(
      within(popular).getAllByRole("link", { name: "React.js" })[0],
    ).toHaveAttribute("href", "/admin/content/react");
    const missed = section("Most Missed Questions");
    expect(
      within(missed).getAllByRole("link", { name: "Event Loop" })[0],
    ).toHaveAttribute("href", "/admin/content/nodejs/node-event-loop");
  });

  it("links to the admin's Account Settings", async () => {
    await render();
    expect(
      screen.getByRole("link", { name: "Account settings" }),
    ).toHaveAttribute("href", "/admin/account");
  });

  it("sends a guest to log in", async () => {
    await render("/admin/dashboard", null);
    expect(
      await screen.findByRole("heading", { name: "Login" }),
    ).toBeInTheDocument();
    expect(url()).toBe("URL /login");
  });

  it("turns a student away", async () => {
    await render("/admin/dashboard", STUDENT);
    expect(
      await screen.findByRole("heading", { name: "Unauthorized" }),
    ).toBeInTheDocument();
  });
});
