import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import SummaryTiles from "./SummaryTiles";
import { overview, subjectScore } from "./fixtures";
import type { Overview } from "../types";

const setup = (data: Overview) =>
  render(
    <MemoryRouter>
      <SummaryTiles overview={data} />
    </MemoryRouter>,
  );

describe("SummaryTiles", () => {
  it("shows the overall average in a donut, with a tooltip explaining it", () => {
    setup(overview({ average: 72 }));
    expect(screen.getByText("72%")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "About Overall Average" })).toHaveAccessibleDescription(
      /latest score on every set you've tested/,
    );
  });

  it("says there are no tests yet instead of an average", () => {
    setup(overview({ average: null, strongest: null, weakest: null }));
    expect(screen.getByText("No tests yet")).toBeInTheDocument();
    expect(screen.queryByText(/%$/)).not.toBeInTheDocument();
  });

  it("lists the three counts as terms and values", () => {
    setup(overview({ testsTaken: 4, questionsAnswered: 40, questionsMastered: 12 }));
    const terms = screen.getAllByRole("term").map((t) => t.textContent);
    const values = screen.getAllByRole("definition").map((d) => d.textContent);
    expect(terms).toEqual(["Tests Taken", "Questions Answered", "Questions Mastered"]);
    expect(values).toEqual(["4", "40", "12"]);
  });

  it("links the strongest and weakest subjects to Study and Test", () => {
    setup(overview());
    expect(screen.getByText("React.js")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Study React.js" })).toHaveAttribute("href", "/study/react");
    expect(screen.getByRole("link", { name: "Test React.js" })).toHaveAttribute("href", "/test/react");
    expect(screen.getByRole("link", { name: "Study JavaScript" })).toHaveAttribute("href", "/study/javascript");
    expect(screen.getByRole("link", { name: "Test JavaScript" })).toHaveAttribute("href", "/test/javascript");
  });

  it("shows each subject's average score under its name", () => {
    setup(
      overview({
        strongest: subjectScore({ subjectSlug: "react", name: "React.js", score: 90 }),
        weakest: subjectScore({ score: 48 }),
      }),
    );
    const strongest = screen.getByRole("heading", { name: "Strongest Subject" }).parentElement!;
    const weakest = screen.getByRole("heading", { name: "Weakest Subject" }).parentElement!;
    expect(strongest).toHaveTextContent("React.jsAverage Score: 90%");
    expect(weakest).toHaveTextContent("JavaScriptAverage Score: 48%");
  });

  it("shows a dash and no buttons for a missing subject", () => {
    setup(overview({ weakest: null }));
    const weakest = screen.getByRole("heading", { name: "Weakest Subject" }).parentElement!;
    expect(weakest).toHaveTextContent("Weakest Subject—");
    expect(weakest).not.toHaveTextContent("Average Score");
    expect(screen.getAllByRole("link")).toHaveLength(2);
  });

  it("shows dashes for both subjects before any test", () => {
    setup(overview({ average: null, strongest: null, weakest: null }));
    expect(screen.getAllByText("—")).toHaveLength(2);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
