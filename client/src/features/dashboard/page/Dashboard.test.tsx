import { describe, expect, it } from "vitest";
import { fireEvent, screen, within } from "@testing-library/react";
import { renderRoutes, STUDENT } from "../../../test/renderWithProviders";
import StudentRoutes from "../../../router/StudentRoutes";
import { dashboardLoader } from "../loader";

// Uses the real mock content and seeded history, through the real route.
const render = () =>
  renderRoutes(StudentRoutes, { route: "/dashboard", user: STUDENT });
const section = (name: string) => screen.getByRole("region", { name });

describe("dashboard page", () => {
  it("shows the summary tiles from the seeded history", async () => {
    const { overview } = dashboardLoader();
    await render();
    expect(
      screen.getByRole("heading", { level: 1, name: "Dashboard" }),
    ).toBeInTheDocument();
    const averageTile = screen.getByRole("heading", { name: "Overall Average" })
      .parentElement!.parentElement!;
    expect(averageTile).toHaveTextContent(`${overview.average}%`);
    expect(
      screen.getByText("Tests Taken").nextElementSibling,
    ).toHaveTextContent(String(overview.testsTaken));
    expect(
      screen.getByText("Strongest Subject").nextElementSibling,
    ).toHaveTextContent(overview.strongest!.name);
  });

  it("explains the overall average in a tooltip, and links the strongest subject", async () => {
    const { strongest } = dashboardLoader().overview;
    await render();
    const info = screen.getByRole("button", { name: "About Overall Average" });
    expect(
      document.getElementById(info.getAttribute("aria-describedby")!),
    ).toHaveTextContent(/Each set counts once/);
    expect(
      screen.getByRole("link", { name: `Study ${strongest!.name}` }),
    ).toHaveAttribute("href", `/study/${strongest!.subjectId}`);
    expect(
      screen.getByRole("link", { name: `Test ${strongest!.name}` }),
    ).toHaveAttribute("href", `/test/${strongest!.subjectId}`);
  });

  it("links subject and set names in the tables to Study", async () => {
    const [set] = dashboardLoader().testedSets;
    await render();
    const table = section("Test History");
    expect(
      within(table).getAllByRole("link", { name: set.subjectName })[0],
    ).toHaveAttribute("href", `/study/${set.subjectId}`);
    expect(within(table).getByRole("link", { name: set.name })).toHaveAttribute(
      "href",
      `/study/${set.subjectId}/${set.setId}`,
    );
  });

  it("draws both calendars with their streaks", async () => {
    await render();
    for (const name of ["Study Streak", "Test Streak"]) {
      const calendar = section(name);
      expect(
        within(calendar).getByRole("img", {
          name: /active on \d+ days? in the last 26 weeks/,
        }),
      ).toBeInTheDocument();
      expect(within(calendar).getByText(/^Current/)).toBeInTheDocument();
    }
  });

  it("lists every table's rows, with a count in its header", async () => {
    const data = dashboardLoader();
    await render();
    const rows = (name: string) =>
      within(section(name)).getAllByRole("row").length - 1;
    expect(rows("Subject Overview")).toBe(data.subjects.length);
    expect(rows("Needs Review")).toBe(data.needsReview.length);
    expect(rows("Mastered Sets")).toBe(data.masteredSets.length);
    expect(rows("Test History")).toBe(data.testedSets.length);
    expect(
      within(section("Test History")).getByText(
        `${data.testedSets.length} sets`,
      ),
    ).toBeInTheDocument();
  });

  it("links each Needs Review set to studying and testing it", async () => {
    const [first] = dashboardLoader().needsReview;
    await render();
    const table = section("Needs Review");
    const path = `${first.subjectId}/${first.setId}`;
    expect(
      within(table).getAllByRole("link", { name: `Study ${first.name}` })[0],
    ).toHaveAttribute("href", `/study/${path}`);
    expect(
      within(table).getAllByRole("link", { name: `Test ${first.name}` })[0],
    ).toHaveAttribute("href", `/test/${path}`);
  });

  it("shows a table's explanation on focus and hides it on Esc", async () => {
    await render();
    const info = screen.getByRole("button", { name: "About Mastered Sets" });
    const tooltip = document.getElementById(
      info.getAttribute("aria-describedby")!,
    )!;
    expect(tooltip).toHaveTextContent(/every card was mastered/);
    expect(tooltip).not.toBeVisible();
    fireEvent.focus(info);
    expect(tooltip).toBeVisible();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(tooltip).not.toBeVisible();
  });
});
