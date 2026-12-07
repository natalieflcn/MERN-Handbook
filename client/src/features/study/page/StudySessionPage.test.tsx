import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import StudySessionPage from "./StudySessionPage";
import Study from "./Study";
import { renderRoutes, STUDENT } from "../../../test/renderWithProviders";
import type { Subject } from "../types";

// A small, fixed set of content so the tests can predict exactly what shows.
// "Fixture" is the second subject, so going back to it proves the selected
// subject was carried over (the default would be "Alpha").
vi.mock("../data/mockStudyData", () => {
  const card = (n: number) => ({
    id: `q${n}`,
    question: `Question ${n}?`,
    answer: `Answer ${n}.`,
  });
  const SUBJECTS: Subject[] = [
    {
      id: "alpha",
      name: "Alpha",
      description: "First subject.",
      sets: [{ id: "alpha-set", title: "Alpha Set", description: "", cards: [card(9)] }],
    },
    {
      id: "fixture",
      name: "Fixture",
      description: "Test subject.",
      sets: [
        {
          id: "four",
          title: "Four Cards",
          description: "",
          cards: [card(1), card(2), card(3), card(4)],
        },
        { id: "solo", title: "Solo Card", description: "", cards: [card(5)] },
      ],
    },
  ];
  return {
    SUBJECTS,
    countCards: (s: Subject) => s.sets.reduce((n, set) => n + set.cards.length, 0),
    findSet: (id: string) => {
      for (const subject of SUBJECTS) {
        const set = subject.sets.find((s) => s.id === id);
        if (set) return { subject, set };
      }
      return null;
    },
  };
});

const routes = [
  { path: "/study", element: <Study /> },
  { path: "/study/:setId", element: <StudySessionPage /> },
];

function renderSession(setId = "four", user: typeof STUDENT | null = null) {
  renderRoutes(routes, { route: `/study/${setId}`, user });
  return userEvent.setup();
}

const gradeButtons = () => screen.getAllByRole("button", { name: /^Grade \d:/ });
const gradeButton = (n: number) =>
  screen.getByRole("button", { name: new RegExp(`^Grade ${n}:`) });

async function revealAndGrade(user: ReturnType<typeof userEvent.setup>, grade: number) {
  await user.click(screen.getByRole("button", { name: "Reveal Answer" }));
  await user.click(gradeButton(grade));
}

// The summary row for a grade, e.g. "Didn't understand 12 times ... 100%".
const gradeRow = (outcome: string) => screen.getByText(outcome, { exact: false }).closest("li")!;

beforeEach(() => {
  // Always the first eligible card, so the order is predictable: with every
  // card in the same box, that's the next card in set order that isn't the
  // one just answered.
  vi.spyOn(Math, "random").mockReturnValue(0);
});

describe("study session: one card at a time", () => {
  it("starts on the first card with the answer hidden and grading locked", () => {
    renderSession();

    expect(screen.getByRole("heading", { level: 1, name: "Four Cards" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Back to Fixture sets/ })).toBeInTheDocument();
    expect(screen.getByText("4 of 4 cards remaining")).toBeInTheDocument();
    expect(screen.getByText("Try 1 of 3")).toBeInTheDocument();
    expect(screen.getByText("Question 1?")).toBeInTheDocument();
    expect(screen.queryByText("Answer 1.")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Reveal the answer to grade" })).toBeInTheDocument();
    for (const button of gradeButtons()) expect(button).toBeDisabled();
  });

  it("never shows boxes to the user", () => {
    renderSession();
    expect(screen.queryByText(/Box \d/)).not.toBeInTheDocument();
  });

  it("reveals the answer and unlocks grading; hiding it keeps grading unlocked", async () => {
    const user = renderSession();

    await user.click(screen.getByRole("button", { name: "Reveal Answer" }));
    expect(screen.getByText("Answer 1.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Hide Answer" })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("heading", { name: "How well did you know it?" })).toBeInTheDocument();
    for (const button of gradeButtons()) expect(button).toBeEnabled();

    await user.click(screen.getByRole("button", { name: "Hide Answer" }));
    expect(screen.queryByText("Answer 1.")).not.toBeInTheDocument();
    for (const button of gradeButtons()) expect(button).toBeEnabled();
  });

  it("grading moves to the next card and resets the reveal", async () => {
    const user = renderSession();
    await revealAndGrade(user, 4);

    expect(screen.getByText("Question 2?")).toBeInTheDocument();
    expect(screen.queryByText("Question 1?")).not.toBeInTheDocument();
    expect(screen.queryByText("Answer 2.")).not.toBeInTheDocument();
    expect(screen.getByText("3 of 4 cards remaining")).toBeInTheDocument();
    expect(screen.getByText("1 card mastered")).toBeInTheDocument();
    expect(screen.getByText("1 answer given")).toBeInTheDocument();
    for (const button of gradeButtons()) expect(button).toBeDisabled();
    // Focus lands on the new card's Reveal button, ready for the keyboard.
    expect(screen.getByRole("button", { name: "Reveal Answer" })).toHaveFocus();
  });

  it("shows the grades a card was given on earlier tries this session", async () => {
    const user = renderSession();
    await revealAndGrade(user, 2); // Question 1: Shaky
    await revealAndGrade(user, 4); // Question 2: mastered → Question 1 returns

    expect(screen.getByText("Question 1?")).toBeInTheDocument();
    expect(screen.getByText("Try 2 of 3")).toBeInTheDocument();
    expect(screen.getByText("Try 1: graded 2, Shaky")).toBeInTheDocument();
    expect(screen.getByText("Try 2: now")).toBeInTheDocument();
    expect(screen.getByText("Try 3: not yet")).toBeInTheDocument();
  });

  it("grades with keys 1–4, but only after the answer was revealed", async () => {
    const user = renderSession();

    await user.keyboard("4");
    expect(screen.getByText("Question 1?")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Reveal Answer" }));
    await user.keyboard("4");
    expect(screen.getByText("Question 2?")).toBeInTheDocument();
    expect(screen.getByText("1 card mastered")).toBeInTheDocument();
  });

  it("shows 'Set not found' for an unknown set", () => {
    renderSession("nope");
    expect(screen.getByRole("heading", { name: "Set not found" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Back to all sets/ })).toBeInTheDocument();
  });

  it("goes back to the set's own subject on the Study page", async () => {
    const user = renderSession();
    await user.click(screen.getByRole("link", { name: /Back to Fixture sets/ }));

    expect(screen.getByRole("heading", { level: 2, name: "Fixture" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Fixture" })).toHaveAttribute("aria-current", "true");
  });
});

describe("session summary", () => {
  it("every card mastered first try: no review section, all grades are 4", async () => {
    const user = renderSession();
    for (let i = 0; i < 4; i++) await revealAndGrade(user, 4);

    const heading = screen.getByRole("heading", { name: "Session Complete" });
    expect(heading).toHaveFocus();
    expect(screen.getByText("0 of 4 cards remaining")).toBeInTheDocument();
    expect(screen.getByText("4 cards mastered")).toBeInTheDocument();
    expect(screen.getByText("0 cards retired")).toBeInTheDocument();

    const firstTry = screen.getByText("Mastered in 1 Try").closest("div")!;
    expect(firstTry).toHaveTextContent("4 cards");
    expect(screen.getByText("Mastered in 2 Tries").closest("div")).toHaveTextContent("0 cards");

    expect(gradeRow("Explained it like an engineer")).toHaveTextContent("4 times");
    expect(gradeRow("Explained it like an engineer")).toHaveTextContent("100%");
    expect(gradeRow("Didn't understand")).toHaveTextContent("0 times");
    expect(gradeRow("Didn't understand")).toHaveTextContent("0%");

    expect(screen.queryByRole("heading", { name: "Review These Next" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Grade/ })).not.toBeInTheDocument();
  });

  it("every card retired: shows the first 3 to review and counts answers", async () => {
    const user = renderSession();
    // 4 cards × 3 tries, always "Don't Know".
    for (let i = 0; i < 12; i++) await revealAndGrade(user, 1);

    expect(screen.getByRole("heading", { name: "Session Complete" })).toBeInTheDocument();
    expect(screen.getByText("4 cards retired")).toBeInTheDocument();
    expect(screen.getByText("12 answers given")).toBeInTheDocument();
    expect(gradeRow("Didn't understand")).toHaveTextContent("12 times");
    expect(gradeRow("Didn't understand")).toHaveTextContent("100%");

    const review = screen.getByRole("heading", { name: "Review These Next" }).closest("section")!;
    expect(within(review).getByText(/Showing 3 of 4\./)).toBeInTheDocument();
    const items = within(review).getAllByRole("listitem");
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveTextContent("Question 1?");
    expect(items[0]).toHaveTextContent("Answer 1.");
  });

  it("counts 'Mastered in N Tries' and 'Cards Improved'", async () => {
    const user = renderSession();
    // Q1: 1 → (later) 4 on its 2nd try. Others mastered first try.
    await revealAndGrade(user, 1); // Q1 try 1
    await revealAndGrade(user, 4); // Q2 → Q1 comes back
    await revealAndGrade(user, 4); // Q1 try 2: mastered
    await revealAndGrade(user, 4); // Q3
    await revealAndGrade(user, 4); // Q4

    expect(screen.getByText("Mastered in 1 Try").closest("div")).toHaveTextContent("3 cards");
    expect(screen.getByText("Mastered in 2 Tries").closest("div")).toHaveTextContent("1 card");
    expect(screen.getByText("Cards Improved").closest("div")).toHaveTextContent("1");
    expect(gradeRow("Didn't understand")).toHaveTextContent("once");
    expect(gradeRow("Didn't understand")).toHaveTextContent("20%");
    expect(gradeRow("Explained it like an engineer")).toHaveTextContent("80%");
  });

  it("shows time studied and time per answer", async () => {
    // Session starts at t=0s and the last answer lands at t=30s.
    let now = 0;
    vi.spyOn(Date, "now").mockImplementation(() => now);
    const user = renderSession("solo");
    now = 30_000;
    await revealAndGrade(user, 4);

    expect(screen.getByText("Time Studied").closest("div")).toHaveTextContent("30s");
    expect(screen.getByText("Time Per Answer").closest("div")).toHaveTextContent("30s");
  });

  it("restarts a fresh session with grading locked again", async () => {
    const user = renderSession();
    for (let i = 0; i < 4; i++) await revealAndGrade(user, 4);
    await user.click(screen.getByRole("button", { name: "Study This Set Again" }));

    expect(screen.getByText("4 of 4 cards remaining")).toBeInTheDocument();
    expect(screen.getByText("0 answers given")).toBeInTheDocument();
    for (const button of gradeButtons()) expect(button).toBeDisabled();
    expect(screen.getByRole("button", { name: "Reveal Answer" })).toHaveFocus();
  });

  it("restart of a one-card set doesn't carry over the reveal (turn numbers repeat)", async () => {
    const user = renderSession("solo");
    await revealAndGrade(user, 4); // finishes at turn 1; the reveal was at turn 0
    await user.click(screen.getByRole("button", { name: "Study This Set Again" }));

    expect(screen.queryByText("Answer 5.")).not.toBeInTheDocument();
    for (const button of gradeButtons()) expect(button).toBeDisabled();
  });

  it("shows guests the sign-up panel", async () => {
    const user = renderSession("solo");
    await revealAndGrade(user, 4);
    expect(screen.getByRole("link", { name: "Create an account" })).toHaveAttribute("href", "/signup");
  });

  it("hides the sign-up panel from signed-in students", async () => {
    const user = renderSession("solo", STUDENT);
    await revealAndGrade(user, 4);
    expect(screen.queryByRole("link", { name: "Create an account" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Study This Set Again" })).toBeInTheDocument();
  });

  it("'Return to {subject}' goes back to the Study page", async () => {
    const user = renderSession("solo");
    await revealAndGrade(user, 4);
    await user.click(screen.getByRole("link", { name: "Return to Fixture" }));
    expect(screen.getByRole("heading", { level: 1, name: "Study" })).toBeInTheDocument();
  });
});
