import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import type { ReactNode } from "react";
import { MasteredSets, NeedsReview, SubjectOverview, TestHistory } from "./DashboardTables";
import { subjectScore, testedSet } from "./fixtures";

const setup = (ui: ReactNode) => render(<MemoryRouter>{ui}</MemoryRouter>);
const dataRows = () => screen.getAllByRole("row").slice(1);

describe("SubjectOverview", () => {
  it("shows each subject's average, best and worst set, and times", () => {
    setup(<SubjectOverview subjects={[subjectScore()]} />);
    expect(screen.getByText("1 subject")).toBeInTheDocument();
    const [row] = dataRows();
    expect(within(row).getByRole("rowheader")).toHaveTextContent("JavaScript");
    expect(row).toHaveTextContent("65%");
    expect(within(row).getAllByText("Dec 5, 2026")).toHaveLength(2);
    expect(within(row).getAllByText("11:19 AM")).toHaveLength(2);
  });

  it("links the subject and its best and worst sets to Study", () => {
    setup(<SubjectOverview subjects={[subjectScore()]} />);
    expect(screen.getByRole("link", { name: "JavaScript" })).toHaveAttribute("href", "/study/javascript");
    expect(screen.getByRole("link", { name: "Closures" })).toHaveAttribute("href", "/study/javascript/js-closures");
    expect(screen.getByRole("link", { name: "Promises" })).toHaveAttribute("href", "/study/javascript/js-promises");
  });

  it("shows a dash for the worst set and Never for an unstudied subject", () => {
    setup(<SubjectOverview subjects={[subjectScore({ weakest: null, lastStudiedAt: null })]} />);
    const [row] = dataRows();
    expect(within(row).getByText("—")).toBeInTheDocument();
    expect(within(row).getByText("Never")).toBeInTheDocument();
  });

  it("shows its empty message and no table without subjects", () => {
    setup(<SubjectOverview subjects={[]} />);
    expect(screen.getByText("0 subjects")).toBeInTheDocument();
    expect(screen.getByText("Take a test and its subject will show up here.")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });
});

describe("NeedsReview and TestHistory", () => {
  const sets = [
    testedSet(),
    testedSet({ subjectSlug: "sql", subjectName: "SQL", setId: "2", setSlug: "sql-joins", name: "Joins", score: 35 }),
  ];

  it.each([
    ["Needs Review", NeedsReview],
    ["Test History", TestHistory],
  ])("%s lists every set given, in order, with its score", (title, Table) => {
    setup(<Table sets={sets} />);
    expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
    expect(screen.getByText("2 sets")).toBeInTheDocument();
    const rows = dataRows();
    expect(rows.map((r) => within(r).getByRole("rowheader").textContent)).toEqual(["Closures", "Joins"]);
    expect(rows[1]).toHaveTextContent("35%");
  });

  it("links each row's names, and its Study and Test buttons", () => {
    setup(<NeedsReview sets={sets} />);
    const row = dataRows()[1];
    const link = (name: string) => within(row).getByRole("link", { name });
    expect(link("SQL")).toHaveAttribute("href", "/study/sql");
    expect(link("Joins")).toHaveAttribute("href", "/study/sql/sql-joins");
    expect(link("Study Joins")).toHaveAttribute("href", "/study/sql/sql-joins");
    expect(link("Test Joins")).toHaveAttribute("href", "/test/sql/sql-joins");
  });

  it("names the button column for screen readers only", () => {
    setup(<TestHistory sets={sets} />);
    expect(screen.getByRole("columnheader", { name: "Actions" }).firstElementChild).toHaveClass("sr-only");
  });

  it("uses the singular for one set", () => {
    setup(<TestHistory sets={[testedSet()]} />);
    expect(screen.getByText("1 set")).toBeInTheDocument();
  });

  it("shows each table's own empty message", () => {
    setup(
      <>
        <NeedsReview sets={[]} />
        <TestHistory sets={[]} />
      </>,
    );
    expect(screen.getByText(/Nothing to review: every set you've tested scored 60% or more/)).toBeInTheDocument();
    expect(screen.getByText("Sets you test will be listed here.")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("explains the 60% line in the Needs Review tooltip", () => {
    setup(<NeedsReview sets={sets} />);
    const info = screen.getByRole("button", { name: "About Needs Review" });
    fireEvent.focus(info);
    expect(screen.getByRole("tooltip")).toHaveTextContent(/below 60%/);
  });
});

describe("MasteredSets", () => {
  it("shows how many times each set was tested, and no buttons", () => {
    setup(<MasteredSets sets={[testedSet({ score: 100, attempts: 7 })]} />);
    const [row] = dataRows();
    expect(within(row).getAllByRole("cell")[1]).toHaveTextContent("7");
    expect(within(row).getAllByRole("link").map((l) => l.textContent)).toEqual(["JavaScript", "Closures"]);
  });

  it("shows its empty message without mastered sets", () => {
    setup(<MasteredSets sets={[]} />);
    expect(screen.getByText("0 sets")).toBeInTheDocument();
    expect(screen.getByText("Score 100% on a set's test and it will be listed here.")).toBeInTheDocument();
  });
});
