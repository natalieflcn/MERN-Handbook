import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RouterProvider, createMemoryRouter } from "react-router";
import type { RouteObject } from "react-router";
import { AuthContext, type User } from "../features/auth/AuthContext";
import { STUDENT } from "../test/renderWithProviders";
import AppRouter from "./AppRouter";
import * as authApi from "../features/auth/authApi";
import * as contentApi from "../features/content/contentApi";

// AppRouter's own route tree (the real layouts, guards, pages and loaders)
// in a memory router, because AppRouter's browser router can't start at a
// chosen URL. Plus one extra route whose loader throws, for the "Something
// Went Wrong" page.

const ADMIN: User = {
  id: "a1",
  name: "Test Admin",
  email: "admin@example.com",
  role: "admin",
  joinedAt: new Date(2026, 10, 2).getTime(),
};

const boom: RouteObject = {
  path: "boom",
  loader: () => {
    throw new Error("boom");
  },
};

// Adds /boom beside the pages under "/", inside their error boundary.
const routes = (AppRouter.routes as RouteObject[]).map((route) =>
  route.path === "/"
    ? {
        ...route,
        children: route.children?.map((group) => ({
          ...group,
          children: [...(group.children ?? []), boom],
        })),
      }
    : route,
) as RouteObject[];

async function renderApp(route: string, user: User | null = null) {
  const router = createMemoryRouter(routes, { initialEntries: [route] });
  if (!router.state.initialized) {
    await new Promise<void>((resolve) => {
      const unsubscribe = router.subscribe((state) => {
        if (state.initialized) {
          unsubscribe();
          resolve();
        }
      });
    });
  }
  render(
    <AuthContext.Provider
      value={{
        user,
        login: () => {},
        logout: () => {},
        updateUser: () => {},
      }}
    >
      <RouterProvider router={router} />
    </AuthContext.Provider>,
  );
  return { router, user: userEvent.setup() };
}

beforeEach(() => {
  contentApi.resetMockContent();
  authApi.resetMockAccounts();
  authApi.seedMockUsers();
});

const path = (router: { state: { location: { pathname: string } } }) =>
  router.state.location.pathname;
const mainNav = () => screen.getByRole("navigation", { name: "Main" });
// Every <title> in the document, so "exactly one" can be checked.
const titles = () =>
  Array.from(document.querySelectorAll("title")).map((t) => t.textContent);
const expectTitle = (page: string) =>
  waitFor(() => expect(titles()).toEqual([`SWE Handbook | ${page}`]));
const heading = (name: string) =>
  screen.findByRole("heading", { level: 1, name });

// ---- Error pages' way out, by role --------------------------------------

const ROLES = [
  { role: "guest", user: null, label: "Back to Home", to: "/" },
  {
    role: "student",
    user: STUDENT,
    label: "Back to Dashboard",
    to: "/dashboard",
  },
  {
    role: "admin",
    user: ADMIN,
    label: "Back to Dashboard",
    to: "/admin/dashboard",
  },
] as const;

describe.each(ROLES)("error pages for a $role", ({ user, label, to }) => {
  it("shows Not Found for an unknown URL, with a link (not a redirect) to the role's home", async () => {
    const { router } = await renderApp("/no/such/page", user);
    expect(await heading("Not Found")).toBeInTheDocument();
    expect(screen.getByText("This page doesn't exist.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: label })).toHaveAttribute(
      "href",
      to,
    );
    expect(path(router)).toBe("/no/such/page");
  });

  it("keeps the role's own nav around the Not Found page", async () => {
    await renderApp("/no/such/page", user);
    await heading("Not Found");
    expect(mainNav()).toBeInTheDocument();
    const logout = within(mainNav()).queryByRole("link", { name: "Logout" });
    const login = within(mainNav()).queryByRole("link", { name: "Login" });
    expect(Boolean(logout)).toBe(user !== null);
    expect(Boolean(login)).toBe(user === null);
  });

  it("offers the same way out on the generic error page", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    await renderApp("/boom", user);
    expect(await heading("Something Went Wrong")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: label })).toHaveAttribute(
      "href",
      to,
    );
  });

  it("follows the link to the role's home when it is clicked", async () => {
    const { router, user: events } = await renderApp("/no/such/page", user);
    await heading("Not Found");
    await events.click(screen.getByRole("link", { name: label }));
    await waitFor(() => expect(path(router)).toBe(to));
  });
});

describe("unknown /admin URLs", () => {
  it("shows an admin Not Found with a link to the admin Dashboard", async () => {
    const { router } = await renderApp("/admin/nope/deeper", ADMIN);
    expect(await heading("Not Found")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Back to Dashboard" }),
    ).toHaveAttribute("href", "/admin/dashboard");
    expect(path(router)).toBe("/admin/nope/deeper");
  });

  it("sends a guest to /login", async () => {
    const { router } = await renderApp("/admin/nope");
    expect(await heading("Log in")).toBeInTheDocument();
    expect(path(router)).toBe("/login");
  });

  it("sends a student to Access Denied, with a link to their Dashboard", async () => {
    const { router } = await renderApp("/admin/nope", STUDENT);
    expect(await heading("Access Denied")).toBeInTheDocument();
    expect(path(router)).toBe("/unauthorized");
    expect(screen.getByText("This page is for admins.")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Back to Dashboard" }),
    ).toHaveAttribute("href", "/dashboard");
  });
});

describe("Access Denied", () => {
  it("tells a guest they don't have access, with a link home", async () => {
    await renderApp("/unauthorized");
    expect(await heading("Access Denied")).toBeInTheDocument();
    expect(
      screen.getByText("You don't have access to this page."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to Home" })).toHaveAttribute(
      "href",
      "/",
    );
  });

  it("tells a student the page is for admins", async () => {
    await renderApp("/unauthorized", STUDENT);
    expect(await heading("Access Denied")).toBeInTheDocument();
    expect(screen.getByText("This page is for admins.")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Back to Dashboard" }),
    ).toHaveAttribute("href", "/dashboard");
  });

  it("tells an admin the page is for students, with a link to the admin Dashboard", async () => {
    await renderApp("/unauthorized", ADMIN);
    expect(await heading("Access Denied")).toBeInTheDocument();
    expect(screen.getByText("This page is for students.")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Back to Dashboard" }),
    ).toHaveAttribute("href", "/admin/dashboard");
  });

  it.each(["/dashboard", "/study", "/test"])(
    "is where an admin lands from %s",
    async (route) => {
      const { router } = await renderApp(route, ADMIN);
      expect(await heading("Access Denied")).toBeInTheDocument();
      expect(path(router)).toBe("/unauthorized");
      expect(
        screen.getByText("This page is for students."),
      ).toBeInTheDocument();
    },
  );
});

describe("a 404 thrown by a loader", () => {
  it("keeps its own link instead of the role's home, for a guest", async () => {
    await renderApp("/study/nope");
    expect(await heading("Not Found")).toBeInTheDocument();
    expect(screen.getByText("This subject doesn't exist.")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Back to all subjects" }),
    ).toHaveAttribute("href", "/study");
    expect(
      screen.queryByRole("link", { name: "Back to Home" }),
    ).not.toBeInTheDocument();
  });

  it("keeps its own link instead of the Dashboard, for a student in Test", async () => {
    await renderApp("/test/javascript/nope", STUDENT);
    expect(await heading("Not Found")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Back to JavaScript sets" }),
    ).toHaveAttribute("href", "/test/javascript");
    expect(
      screen.queryByRole("link", { name: "Back to Dashboard" }),
    ).not.toBeInTheDocument();
  });

  it("keeps its own link instead of the admin Dashboard, for an admin", async () => {
    await renderApp("/admin/content/nope", ADMIN);
    expect(await heading("Not Found")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Back to Subjects" }),
    ).toHaveAttribute("href", "/admin/content");
    expect(
      screen.queryByRole("link", { name: "Back to Dashboard" }),
    ).not.toBeInTheDocument();
  });
});

// ---- Tab titles ----------------------------------------------------------

const subject = "javascript";
const set = "js-scope";
const card = "js-scope-1";

describe("tab titles", () => {
  it.each([
    ["/", "Home"],
    ["/study", "Study"],
    [`/study/${subject}`, "Study"],
    [`/study/${subject}/${set}`, "Study"],
    [`/study/${subject}/${set}/session`, "Study Session"],
    ["/resources", "Resources"],
    ["/login", "Login"],
    ["/signup", "Sign Up"],
    ["/forgot-password", "Forgot Password"],
    ["/reset-password", "Reset Password"],
  ])("names a guest's %s page %s", async (route, page) => {
    await renderApp(route);
    await expectTitle(page);
  });

  it.each([
    ["/dashboard", "Dashboard"],
    ["/study", "Study"],
    [`/study/${subject}/${set}`, "Study"],
    [`/study/${subject}/${set}/session`, "Study Session"],
    ["/test", "Test"],
    [`/test/${subject}`, "Test"],
    [`/test/${subject}/${set}`, "Test"],
    [`/test/${subject}/${set}/session?timer=30`, "Test Session"],
    ["/resources", "Resources"],
    ["/account", "Account Settings"],
  ])("names a student's %s page %s", async (route, page) => {
    await renderApp(route, STUDENT);
    await expectTitle(page);
  });

  describe("admin pages", () => {
    it.each([
      ["/admin/dashboard", "Dashboard"],
      ["/admin/content", "Subjects"],
      ["/admin/content/new", "New Subject"],
      [`/admin/content/${subject}`, "Subject"],
      [`/admin/content/${subject}/edit`, "Edit Subject"],
      [`/admin/content/${subject}/new`, "New Set"],
      [`/admin/content/${subject}/${set}`, "Set"],
      [`/admin/content/${subject}/${set}/edit`, "Edit Set"],
      [`/admin/content/${subject}/${set}/cards/new`, "New Card"],
      [`/admin/content/${subject}/${set}/cards/${card}/edit`, "Edit Card"],
      ["/admin/users", "Users"],
      ["/admin/account", "Account Settings"],
    ])("names an admin's %s page %s", async (route, page) => {
      await renderApp(route, ADMIN);
      await expectTitle(page);
    });

    it("names a user's profile page User Profile", async () => {
      const maya = await authApi.listStudents({
        query: "Maya Chen",
        sort: "joined",
        direction: "desc",
        page: 1,
      });
      await renderApp(`/admin/users/${maya.items[0].id}`, ADMIN);
      await expectTitle("User Profile");
    });
  });

  // index.html has a plain <title>SWE Handbook</title>. React adds each
  // page's own title before it, and the browser shows the first one.
  describe("with index.html's own title in the head", () => {
    let fallback: HTMLTitleElement;
    beforeEach(() => {
      fallback = document.createElement("title");
      fallback.textContent = "SWE Handbook";
      document.head.append(fallback);
    });
    afterEach(() => fallback.remove());

    const expectTabTitle = (title: string) =>
      waitFor(() => expect(document.title).toBe(title));

    it("shows the page's title instead, after every navigation", async () => {
      const { router, user } = await renderApp("/");
      await expectTabTitle("SWE Handbook | Home");

      await user.click(within(mainNav()).getByRole("link", { name: "Study" }));
      await expectTabTitle("SWE Handbook | Study");

      await act(() => router.navigate("/study/nope"));
      await expectTabTitle("SWE Handbook | Not Found");

      await act(() => router.navigate("/resources"));
      await expectTabTitle("SWE Handbook | Resources");

      await act(() => router.navigate(-1));
      await expectTabTitle("SWE Handbook | Not Found");

      // Never more than the page's own title plus the one in index.html.
      expect(titles()).toEqual(["SWE Handbook | Not Found", "SWE Handbook"]);
    });

    it("shows the page's title instead, between admin pages", async () => {
      const { router } = await renderApp("/admin/content", ADMIN);
      await expectTabTitle("SWE Handbook | Subjects");
      await act(() => router.navigate("/admin/users"));
      await expectTabTitle("SWE Handbook | Users");
      await act(() => router.navigate("/admin/nope"));
      await expectTabTitle("SWE Handbook | Not Found");
    });
  });

  it("names the error pages", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    await renderApp("/no/such/page");
    await expectTitle("Not Found");
    cleanup();

    await renderApp("/unauthorized", STUDENT);
    await expectTitle("Access Denied");
    cleanup();

    await renderApp("/boom");
    await expectTitle("Something Went Wrong");
  });

  it("shows the error's title, not the page's, when a loader 404s", async () => {
    await renderApp(`/study/${subject}/nope`);
    await heading("Not Found");
    expect(titles()).toEqual(["SWE Handbook | Not Found"]);
  });

  it("shows the error's title for an unknown admin subject", async () => {
    await renderApp("/admin/content/nope", ADMIN);
    await heading("Not Found");
    expect(titles()).toEqual(["SWE Handbook | Not Found"]);
  });

  it("has exactly one title and changes it as the user navigates", async () => {
    const { user } = await renderApp("/");
    await expectTitle("Home");

    await user.click(
      within(mainNav()).getByRole("link", { name: "Resources" }),
    );
    await expectTitle("Resources");

    await user.click(within(mainNav()).getByRole("link", { name: "Study" }));
    await expectTitle("Study");

    await user.click(within(mainNav()).getByRole("link", { name: "Login" }));
    await expectTitle("Login");
  });

  it("changes between a page and its error title through navigation, leaving one title each time", async () => {
    const { router } = await renderApp("/study");
    await expectTitle("Study");

    await act(() => router.navigate("/study/nope"));
    await expectTitle("Not Found");

    await act(() => router.navigate(`/study/${subject}`));
    await expectTitle("Study");
  });

  it("changes the admin title when moving between admin pages", async () => {
    const { user } = await renderApp("/admin/dashboard", ADMIN);
    await expectTitle("Dashboard");
    await user.click(within(mainNav()).getByRole("link", { name: "Users" }));
    await expectTitle("Users");
    await user.click(within(mainNav()).getByRole("link", { name: "Subjects" }));
    await expectTitle("Subjects");
  });
});

// ---- Scrolling -----------------------------------------------------------

describe("scrolling", () => {
  // jsdom doesn't implement scrollTo, so stub it and count the calls.
  function stubScroll() {
    return vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  }

  it("scrolls to the top when the user goes to a new page", async () => {
    const scrollTo = stubScroll();
    const { router, user } = await renderApp("/study");
    scrollTo.mockClear();

    await user.click(
      within(screen.getByRole("navigation", { name: "Subjects" })).getByRole(
        "link",
        { name: "JavaScript" },
      ),
    );
    await waitFor(() => expect(path(router)).toBe(`/study/${subject}`));
    await waitFor(() => expect(scrollTo).toHaveBeenCalledWith(0, 0));
  });

  it("scrolls to the top when moving through the nav, in the admin layout too", async () => {
    const scrollTo = stubScroll();
    const { router, user } = await renderApp("/admin/dashboard", ADMIN);
    scrollTo.mockClear();

    await user.click(within(mainNav()).getByRole("link", { name: "Users" }));
    await waitFor(() => expect(path(router)).toBe("/admin/users"));
    await waitFor(() => expect(scrollTo).toHaveBeenCalledWith(0, 0));
  });

  it("returns to where the page was scrolled on Back, and again on Forward", async () => {
    const scrollTo = stubScroll();
    const scrollY = vi.spyOn(window, "scrollY", "get").mockReturnValue(0);
    const { router } = await renderApp("/study");

    scrollY.mockReturnValue(420);
    await act(() => router.navigate(`/study/${subject}`));
    await waitFor(() => expect(scrollTo).toHaveBeenLastCalledWith(0, 0));

    scrollY.mockReturnValue(150);
    await act(() => router.navigate(-1));
    await waitFor(() => expect(scrollTo).toHaveBeenLastCalledWith(0, 420));

    scrollY.mockReturnValue(420);
    await act(() => router.navigate(1));
    await waitFor(() => expect(scrollTo).toHaveBeenLastCalledWith(0, 150));
  });

  // Each "doesn't scroll" test waits until the page shows the new list:
  // the scroll would happen as that page renders.
  it.each([
    ["Study", `/study/${subject}`],
    ["Test", `/test/${subject}`],
  ])("doesn't scroll when a %s list is sorted", async (_, route) => {
    const scrollTo = stubScroll();
    const { router, user } = await renderApp(route, STUDENT);
    await heading("JavaScript");
    scrollTo.mockClear();

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Sort by" }),
      "Sort: Name Z–A",
    );
    await waitFor(() => expect(router.state.location.search).toBe("?dir=desc"));
    await waitFor(() =>
      expect(
        within(screen.getByRole("region", { name: "Sets" }))
          .getAllByRole("heading", { level: 3 })
          .map((h) => h.textContent),
      ).toEqual(["Variables & Scope", "Promises & Async", "Closures"]),
    );
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it.each([
    ["Study", `/study/${subject}`],
    ["Test", `/test/${subject}`],
  ])("doesn't scroll when a %s list is searched", async (_, route) => {
    const scrollTo = stubScroll();
    const { router, user } = await renderApp(route, STUDENT);
    await heading("JavaScript");
    scrollTo.mockClear();

    await user.type(
      screen.getByRole("searchbox", { name: "Search sets" }),
      "clo",
    );
    await waitFor(() => expect(router.state.location.search).toBe("?q=clo"));
    expect(await screen.findByText("1 set")).toBeInTheDocument();
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it("doesn't scroll when the admin Users list is sorted", async () => {
    const scrollTo = stubScroll();
    const { router, user } = await renderApp("/admin/users", ADMIN);
    await heading("Users");
    scrollTo.mockClear();

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Sort by" }),
      "Sort: Name A–Z",
    );
    await waitFor(() =>
      expect(router.state.location.search).toBe("?sort=name"),
    );
    expect(
      await screen.findByRole("link", { name: "Aisha Bello" }),
    ).toBeInTheDocument();
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it("doesn't scroll when the admin Subjects list is searched", async () => {
    const scrollTo = stubScroll();
    const { router, user } = await renderApp("/admin/content", ADMIN);
    await heading("Subjects");
    scrollTo.mockClear();

    await user.type(
      screen.getByRole("searchbox", { name: "Search subjects" }),
      "sql",
    );
    await waitFor(() => expect(router.state.location.search).toBe("?q=sql"));
    expect(await screen.findByText("1 subject")).toBeInTheDocument();
    expect(scrollTo).not.toHaveBeenCalled();
  });
});
