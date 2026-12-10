import { describe, expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import { renderRoutes } from "../../../test/renderWithProviders";
import AdminNavBar from "./AdminNavBar";
import MainNavBar from "./MainNavBar";
import StudentNavBar from "./StudentNavBar";

// A link stays highlighted (aria-current="page") on pages nested under it.
// Home is the exception: every URL is under "/".

const nav = () => screen.getByRole("navigation", { name: "Main" });
const link = (name: string) => within(nav()).getByRole("link", { name });
// The names of every highlighted link.
const current = () =>
  within(nav())
    .getAllByRole("link")
    .filter((l) => l.getAttribute("aria-current") === "page")
    .map((l) => l.textContent);

async function show(element: React.ReactNode, route: string) {
  await renderRoutes([{ path: "*", element }], { route });
}

describe("guest NavBar highlighting", () => {
  it.each([
    ["/", "Home"],
    ["/study", "Study"],
    ["/study/javascript", "Study"],
    ["/study/javascript/js-closures", "Study"],
    ["/study/javascript/js-closures/session", "Study"],
    ["/resources", "Resources"],
    ["/login", "Login"],
  ])("highlights only %s's own link: %s", async (route, name) => {
    await show(<MainNavBar />, route);
    expect(current()).toEqual([name]);
  });

  it("doesn't highlight Home on any other page", async () => {
    await show(<MainNavBar />, "/study/javascript");
    expect(link("Home")).not.toHaveAttribute("aria-current");
  });
});

describe("student NavBar highlighting", () => {
  it.each([
    ["/dashboard", "Dashboard"],
    ["/study", "Study"],
    ["/study/react", "Study"],
    ["/test", "Test"],
    ["/test/javascript", "Test"],
    ["/test/javascript/js-scope", "Test"],
    ["/test/javascript/js-scope/session", "Test"],
    ["/resources", "Resources"],
  ])("highlights only the link for %s: %s", async (route, name) => {
    await show(<StudentNavBar />, route);
    expect(current()).toEqual([name]);
  });
});

describe("admin NavBar highlighting", () => {
  it.each([
    ["/admin/dashboard", "Dashboard"],
    ["/admin/content", "Subjects"],
    ["/admin/content/javascript", "Subjects"],
    ["/admin/content/javascript/js-scope/cards/new", "Subjects"],
    ["/admin/users", "Users"],
    ["/admin/users/u-1", "Users"],
  ])("highlights only the link for %s: %s", async (route, name) => {
    await show(<AdminNavBar />, route);
    expect(current()).toEqual([name]);
  });

  it("highlights nothing for a page with no nav link", async () => {
    await show(<AdminNavBar />, "/admin/account");
    expect(current()).toEqual([]);
  });
});
