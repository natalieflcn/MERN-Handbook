import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import AdminSummaryTiles from "./AdminSummaryTiles";
import type { PlatformOverview } from "../rankings";

function overview(overrides: Partial<PlatformOverview> = {}): PlatformOverview {
  return {
    platformAverage: 68,
    students: 25,
    activeStudents: 14,
    newStudents: 4,
    testsTaken: 284,
    studySessions: 269,
    questionsAnswered: 4127,
    cardsCreated: 181,
    ...overrides,
  };
}

const setup = (overrides: Partial<PlatformOverview> = {}, yourCards = 64) =>
  render(
    <AdminSummaryTiles overview={overview(overrides)} yourCards={yourCards} />,
  );

// The Cards Created tile: the section its h2 names.
const cardsTile = () =>
  screen.getByRole("heading", { name: "Cards Created" }).closest("section")!;

// A count's label (its <dt>, which also holds the label's ⓘ).
const termFor = (label: string) =>
  screen.getAllByRole("term").find((t) => t.firstChild?.textContent === label)!;

// The number next to a count's label (its <dd>).
const valueOf = (label: string) => termFor(label).nextElementSibling;

// The labels of a group's counts, without their ⓘ text.
const termLabels = (group: HTMLElement) =>
  within(group)
    .getAllByRole("term")
    .map((t) => t.firstChild?.textContent);

// The text a tooltip button is described by (its role="tooltip" span).
const tooltipText = (name: string) => {
  const button = screen.getByRole("button", { name });
  return document.getElementById(button.getAttribute("aria-describedby")!);
};

describe("AdminSummaryTiles", () => {
  it("shows the platform average in a donut with an explanation", () => {
    setup();
    const tile = screen.getByRole("heading", { name: "Platform Average" })
      .parentElement!.parentElement!;
    expect(within(tile).getByText("68%")).toBeInTheDocument();
    expect(tooltipText("About Platform Average")).toHaveTextContent(
      "The average of every student's latest score on every set they've tested.",
    );
  });

  it("draws the platform average in the extra-large donut", () => {
    setup();
    const donut = screen.getByText("68%").parentElement!;
    expect(donut).toHaveClass("size-36");
    expect(screen.getByText("68%")).toHaveClass("text-3xl");
  });

  it("says there are no tests yet instead of an average", () => {
    setup({ platformAverage: null });
    expect(screen.getByText("No tests yet")).toBeInTheDocument();
    expect(screen.queryByText(/%$/)).not.toBeInTheDocument();
  });

  it("shows an average of 0 as a donut, not as no tests", () => {
    setup({ platformAverage: 0 });
    expect(screen.getByText("0%")).toBeInTheDocument();
    expect(screen.queryByText("No tests yet")).not.toBeInTheDocument();
  });

  it("lists the student counts under a Students heading for screen readers", () => {
    setup();
    const heading = screen.getByRole("heading", { level: 2, name: "Students" });
    expect(heading).toHaveClass("sr-only");
    const group = heading.closest("section")!;
    expect(termLabels(group)).toEqual([
      "Students",
      "Active This Week",
      "New This Week",
    ]);
    expect(valueOf("Active This Week")).toHaveTextContent("14");
    expect(valueOf("New This Week")).toHaveTextContent("4");
    expect(within(group).getAllByRole("definition")[0]).toHaveTextContent("25");
  });

  it("lists the activity counts under an Activity heading for screen readers", () => {
    setup();
    const heading = screen.getByRole("heading", { level: 2, name: "Activity" });
    expect(heading).toHaveClass("sr-only");
    const group = heading.closest("section")!;
    expect(termLabels(group)).toEqual([
      "Tests Taken",
      "Study Sessions",
      "Questions Answered",
    ]);
    expect(valueOf("Tests Taken")).toHaveTextContent("284");
    expect(valueOf("Study Sessions")).toHaveTextContent("269");
  });

  it.each([
    ["Students", "Every student account."],
    [
      "Active This Week",
      "Students who took a test or finished a study session in the last 7 days.",
    ],
    ["New This Week", "Students who joined in the last 7 days."],
    ["Tests Taken", "Every test students have finished, retakes included."],
    [
      "Study Sessions",
      "Every study session students have finished. Sessions left partway aren't counted.",
    ],
    ["Questions Answered", "Every answer graded in a test, retakes included."],
  ])("explains %s in an ⓘ beside its label", (label, text) => {
    setup();
    const button = within(termFor(label)).getByRole("button", {
      name: `About ${label}`,
    });
    expect(
      document.getElementById(button.getAttribute("aria-describedby")!),
    ).toHaveTextContent(text);
  });

  it("has one ⓘ per count and none per group", () => {
    setup();
    expect(
      screen.queryByRole("button", { name: "About Activity" }),
    ).not.toBeInTheDocument();
    // Platform Average, six counts.
    expect(screen.getAllByRole("button", { name: /^About / })).toHaveLength(7);
  });

  it("separates thousands in the counts", () => {
    setup({ questionsAnswered: 4127, testsTaken: 1234567, students: 1000 });
    expect(valueOf("Questions Answered")).toHaveTextContent("4,127");
    expect(valueOf("Tests Taken")).toHaveTextContent("1,234,567");
    expect(
      within(
        screen.getByRole("heading", { name: "Students" }).closest("section")!,
      ).getAllByRole("definition")[0],
    ).toHaveTextContent("1,000");
  });

  it("shows the cards created as a section with an h2 and two stats: By You, then In Total", () => {
    setup({ cardsCreated: 181 }, 64);
    const tile = cardsTile();
    expect(
      within(tile).getByRole("heading", { level: 2, name: "Cards Created" }),
    ).toBeInTheDocument();
    expect(
      within(tile)
        .getAllByRole("term")
        .map((t) => t.textContent),
    ).toEqual(["By You", "In Total"]);
    expect(
      within(tile)
        .getAllByRole("definition")
        .map((d) => d.textContent),
    ).toEqual(["64", "181"]);
  });

  it("puts each label first in the DOM but shows the number above it", () => {
    setup();
    for (const term of within(cardsTile()).getAllByRole("term")) {
      expect(term.nextElementSibling?.tagName).toBe("DD");
      expect(term.parentElement).toHaveClass("flex-col-reverse");
    }
  });

  it("stacks the two stats with a line between them", () => {
    setup();
    const list = within(cardsTile()).getAllByRole("term")[0].closest("dl")!;
    expect(list).toHaveClass("flex-col", "divide-y");
  });

  it("separates thousands in both card counts", () => {
    setup({ cardsCreated: 12500 }, 1234);
    expect(
      within(cardsTile())
        .getAllByRole("definition")
        .map((d) => d.textContent),
    ).toEqual(["1,234", "12,500"]);
  });

  it("no longer says how many admins made the cards", () => {
    setup();
    expect(cardsTile()).not.toHaveTextContent(/admins?/);
  });

  it("gives the card stats no ⓘ of their own", () => {
    setup();
    expect(within(cardsTile()).queryByRole("button")).not.toBeInTheDocument();
  });

  it("shows zeros on an empty platform", () => {
    setup(
      {
        platformAverage: null,
        students: 0,
        activeStudents: 0,
        newStudents: 0,
        testsTaken: 0,
        studySessions: 0,
        questionsAnswered: 0,
        cardsCreated: 0,
      },
      0,
    );
    expect(valueOf("Questions Answered")).toHaveTextContent("0");
    expect(
      within(cardsTile())
        .getAllByRole("definition")
        .map((d) => d.textContent),
    ).toEqual(["0", "0"]);
  });
});
