import { describe, expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Study from "./Study";
import StudySessionPage from "./StudySessionPage";
import { renderRoutes, STUDENT } from "../../../test/renderWithProviders";
import { SUBJECTS, countCards } from "../data/mockStudyData";

// Uses the real mock content, so it also checks the page copes with it.
const routes = [
  { path: "/study", element: <Study /> },
  { path: "/study/:setId", element: <StudySessionPage /> },
];

const [first, second] = SUBJECTS;
const sidebar = () => screen.getByRole("navigation", { name: "Subjects" });
const caret = (subjectName: string, action: "Show" | "Hide") =>
  within(sidebar()).getByRole("button", { name: `${action} ${subjectName} sets` });

describe("Study page (set picker)", () => {
  it("shows the first subject and its sets by default", () => {
    renderRoutes(routes, { route: "/study" });

    expect(screen.getByRole("heading", { level: 2, name: first.name })).toBeInTheDocument();
    const s = first.sets.length;
    expect(
      screen.getByText(`${s} ${s === 1 ? "set" : "sets"} · ${countCards(first)} questions`),
    ).toBeInTheDocument();
    for (const set of first.sets) {
      expect(screen.getByRole("link", { name: `Study ${set.title}` })).toHaveAttribute(
        "href",
        `/study/${set.id}`,
      );
    }
  });

  it("opens only the selected subject in the sidebar at first", () => {
    renderRoutes(routes, { route: "/study" });

    expect(caret(first.name, "Hide")).toHaveAttribute("aria-expanded", "true");
    expect(caret(second.name, "Show")).toHaveAttribute("aria-expanded", "false");
    // A collapsed subject's set links are hidden from everyone.
    const hiddenSet = second.sets[0].title;
    expect(within(sidebar()).queryByRole("link", { name: new RegExp(hiddenSet) })).toBeNull();
  });

  it("caret expands and collapses a subject's sets without selecting it", async () => {
    renderRoutes(routes, { route: "/study" });
    const user = userEvent.setup();

    await user.click(caret(second.name, "Show"));
    expect(caret(second.name, "Hide")).toHaveAttribute("aria-expanded", "true");
    expect(
      within(sidebar()).getByRole("link", { name: new RegExp(second.sets[0].title) }),
    ).toHaveAttribute("href", `/study/${second.sets[0].id}`);
    // Still showing the first subject's sets.
    expect(screen.getByRole("heading", { level: 2, name: first.name })).toBeInTheDocument();

    await user.click(caret(second.name, "Hide"));
    expect(caret(second.name, "Show")).toHaveAttribute("aria-expanded", "false");
  });

  it("selecting a subject shows its sets and opens it in the sidebar", async () => {
    renderRoutes(routes, { route: "/study" });
    const user = userEvent.setup();

    await user.click(within(sidebar()).getByRole("button", { name: second.name }));
    expect(within(sidebar()).getByRole("button", { name: second.name })).toHaveAttribute(
      "aria-current",
      "true",
    );
    expect(within(sidebar()).getByRole("button", { name: first.name })).not.toHaveAttribute(
      "aria-current",
    );
    expect(screen.getByRole("heading", { level: 2, name: second.name })).toBeInTheDocument();
    expect(caret(second.name, "Hide")).toHaveAttribute("aria-expanded", "true");
  });

  it("opens the subject passed back from a session page", () => {
    renderRoutes(routes, {
      route: { pathname: "/study", state: { subjectId: second.id } },
    });
    expect(screen.getByRole("heading", { level: 2, name: second.name })).toBeInTheDocument();
  });

  it("ignores an unknown subject passed in and falls back to the first", () => {
    renderRoutes(routes, {
      route: { pathname: "/study", state: { subjectId: "nope" } },
    });
    expect(screen.getByRole("heading", { level: 2, name: first.name })).toBeInTheDocument();
  });

  it("shows guests a locked 'Sign up to browse' link on every set", () => {
    renderRoutes(routes, { route: "/study" });
    const links = screen.getAllByRole("link", { name: "Sign up to browse" });
    expect(links).toHaveLength(first.sets.length);
    for (const link of links) expect(link).toHaveAttribute("href", "/signup");
    expect(screen.getByText(/Studying as a guest/)).toBeInTheDocument();
  });

  it("doesn't show signed-in students the sign-up prompts", () => {
    renderRoutes(routes, { route: "/study", user: STUDENT });
    expect(screen.queryByRole("link", { name: "Sign up to browse" })).not.toBeInTheDocument();
    expect(screen.queryByText(/Studying as a guest/)).not.toBeInTheDocument();
  });

  it("starts a session from a set's Study button", async () => {
    renderRoutes(routes, { route: "/study" });
    const user = userEvent.setup();
    const set = first.sets[0];

    await user.click(screen.getByRole("link", { name: `Study ${set.title}` }));
    expect(screen.getByRole("heading", { level: 1, name: set.title })).toBeInTheDocument();
    expect(
      screen.getByText(`${set.cards.length} of ${set.cards.length} cards remaining`),
    ).toBeInTheDocument();
  });
});
