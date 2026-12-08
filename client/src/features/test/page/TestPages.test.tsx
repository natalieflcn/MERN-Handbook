import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderRoutes, STUDENT } from "../../../test/renderWithProviders";
import { SUBJECTS } from "../../study/data/mockStudyData";
import { testRoute } from "../testRoute";
import { getTestHistory } from "../data/testHistory";
import { getTrackRecord, latestScore } from "../trackRecord";

// Uses the real mock content. Math.random is pinned just under 1, so the
// shuffle leaves every set in its written order and the tests know which
// question comes next. Fake timers let a 30-second countdown run instantly.

const routes = [testRoute];
const subject = SUBJECTS[0];
const set = subject.sets[0];
const setup = `/test/${subject.id}/${set.id}`;
const session = (timer = 30) => `${setup}/session?timer=${timer}`;

beforeEach(() => {
  // shouldAdvanceTime: the fake clock also moves with real time. Testing
  // Library waits on a real-looking setTimeout(0) after each user action and
  // only knows how to advance Jest's fake timers, not Vitest's, so without
  // this every click would wait forever. The countdown shows whole seconds
  // rounded up, so the few real milliseconds that pass don't change it.
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.spyOn(Math, "random").mockReturnValue(0.999);
});
afterEach(() => {
  vi.useRealTimers();
});

async function render(route: string) {
  await renderRoutes(routes, { route, user: STUDENT });
  // userEvent waits between steps; this makes those waits move the fake clock.
  return userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
}

const sidebar = () => screen.getByRole("navigation", { name: "Subjects" });
const gradeButton = (n: number) =>
  screen.getByRole("button", { name: new RegExp(`^Grade ${n}:`) });
const reveal = () => screen.getByRole("button", { name: "Reveal Answer" });

async function revealAndGrade(user: ReturnType<typeof userEvent.setup>, grade: number) {
  await user.click(reveal());
  await user.click(gradeButton(grade));
}

describe("test picker and setup", () => {
  it("lists the subject's sets, each linking to its test setup", async () => {
    await render("/test");
    expect(screen.getByRole("heading", { level: 2, name: subject.name })).toBeInTheDocument();
    for (const s of subject.sets) {
      expect(screen.getByRole("link", { name: `Test ${s.title}` })).toHaveAttribute(
        "href",
        `/test/${subject.id}/${s.id}`,
      );
    }
    // The shared sidebar links stay under /test.
    expect(within(sidebar()).getByRole("link", { name: subject.name })).toHaveAttribute(
      "href",
      `/test/${subject.id}`,
    );
  });

  it("starts with 30 seconds selected, and Begin starts the test with it", async () => {
    const user = await render(setup);
    expect(screen.getByRole("heading", { level: 1, name: set.title })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "30s" })).toBeChecked();

    await user.click(screen.getByRole("radio", { name: "60s" }));
    await user.click(screen.getByRole("button", { name: "Begin Test" }));

    expect(
      await screen.findByText(`Question 1 of ${set.cards.length}`),
    ).toBeInTheDocument();
    expect(screen.getByText("1:00")).toBeInTheDocument();
  });

  it("accepts a custom duration, and rejects one out of range", async () => {
    const user = await render(setup);
    const custom = screen.getByRole("spinbutton", { name: "Custom seconds per question" });

    await user.type(custom, "5");
    // Typing chooses the custom time: no preset stays checked.
    expect(screen.getByRole("radio", { name: "30s" })).not.toBeChecked();
    await user.click(screen.getByRole("button", { name: "Begin Test" }));
    expect(screen.getByText(/whole number of seconds from 10 to 300/)).toBeInTheDocument();
    expect(custom).toHaveAttribute("aria-invalid", "true");
    expect(custom).toHaveFocus();

    await user.clear(custom);
    await user.type(custom, "45");
    await user.click(screen.getByRole("button", { name: "Begin Test" }));
    expect(await screen.findByText("0:45")).toBeInTheDocument();
  });

  it("clears the custom time when a preset is picked", async () => {
    const user = await render(setup);
    const custom = screen.getByRole("spinbutton", { name: "Custom seconds per question" });
    await user.type(custom, "45");
    await user.click(screen.getByRole("radio", { name: "90s" }));
    expect(custom).toHaveValue(null);
    expect(screen.getByRole("radio", { name: "90s" })).toBeChecked();
  });

  it("shows the track record for a set that has been tested", async () => {
    const record = getTrackRecord(getTestHistory(), set.id)!;
    await render(setup);
    const panel = screen.getByRole("region", { name: "Track Record" });
    expect(within(panel).getByText(new RegExp(`${record.attempts} attempts`))).toBeInTheDocument();
    expect(within(panel).getByText("Latest Score")).toBeInTheDocument();
    expect(within(panel).queryByText("No attempts yet")).not.toBeInTheDocument();
  });

  it("asks for a first attempt on a set that has never been tested", async () => {
    const untested = subject.sets[1];
    expect(getTrackRecord(getTestHistory(), untested.id)).toBeNull();
    await render(`/test/${subject.id}/${untested.id}`);
    const panel = screen.getByRole("region", { name: "Track Record" });
    expect(within(panel).getByText("No attempts yet")).toBeInTheDocument();
  });

  it("explains the scoring scale in a dialog", async () => {
    const user = await render(setup);
    await user.click(screen.getByRole("button", { name: "How are Tests Scored?" }));
    const dialog = screen.getByRole("dialog", { name: "How are Tests Scored?" });
    expect(within(dialog).getByText("Expired")).toBeInTheDocument();
    expect(within(dialog).getByText("0%")).toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows the not-found page, beside the sidebar, for an unknown set", async () => {
    await render(`/test/${subject.id}/nope`);
    expect(screen.getByRole("heading", { level: 1, name: "Not found" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: `Back to ${subject.name} sets` })).toHaveAttribute(
      "href",
      `/test/${subject.id}`,
    );
    expect(sidebar()).toBeInTheDocument();
  });
});

describe("taking a test", () => {
  it("locks grading until the answer is revealed, and pauses the timer then", async () => {
    const user = await render(session());
    expect(screen.getByText(set.cards[0].question)).toBeInTheDocument();
    expect(gradeButton(1)).toBeDisabled();

    act(() => vi.advanceTimersByTime(10_000));
    expect(screen.getByText("0:20")).toBeInTheDocument();

    await user.click(reveal());
    expect(gradeButton(1)).toBeEnabled();
    expect(screen.getByText(/Timer paused at/)).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(60_000));
    // Still on the same question: a paused timer never runs out.
    expect(screen.getByText(set.cards[0].question)).toBeInTheDocument();
  });

  it("doesn't show what each grade does to a card (that's Study only)", async () => {
    await render(session());
    expect(screen.queryByText("Returns for review soonest")).not.toBeInTheDocument();
  });

  it("expires the question and moves on when time runs out, and says so", async () => {
    await render(session());
    act(() => vi.advanceTimersByTime(30_000));

    expect(screen.getByText(set.cards[1].question)).toBeInTheDocument();
    expect(screen.getByText(`Question 2 of ${set.cards.length}`)).toBeInTheDocument();
    // Once in the visible panel, once in the screen reader announcement.
    expect(
      screen.getAllByText("Time ran out, so Question 1 expired."),
    ).toHaveLength(2);
    expect(screen.getByText("0 questions answered")).toBeInTheDocument();
    expect(screen.getByText("1 question expired")).toBeInTheDocument();
    // The new question has a full timer.
    expect(screen.getByText("0:30")).toBeInTheDocument();
  });

  it("asks every card once, then shows the results and saves the test", async () => {
    const saved = getTestHistory().length;
    const previous = latestScore(getTestHistory(), set.id)!;
    const user = await render(session());

    // Question 1 times out; the rest are graded 4.
    act(() => vi.advanceTimersByTime(30_000));
    for (let i = 1; i < set.cards.length; i++) {
      expect(screen.getByText(set.cards[i].question)).toBeInTheDocument();
      await revealAndGrade(user, 4);
    }

    expect(screen.getByRole("heading", { level: 2, name: "Test Complete" })).toHaveFocus();
    const n = set.cards.length;
    const average = (1 + 4 * (n - 1)) / n;
    expect(screen.getByText(average.toFixed(1))).toBeInTheDocument();
    // One expired question (0%), the rest 100%.
    const score = Math.round((100 * (n - 1)) / n);
    const complete = screen.getByRole("region", { name: "Test Complete" });
    // (Not counting the closed scoring dialog, which lists 80%.)
    const shown = within(complete)
      .getAllByText(`${score}%`)
      .filter((el) => !el.closest("dialog"));
    expect(shown).toHaveLength(1);
    expect(screen.getByText("vs. last attempt")).toBeInTheDocument();
    expect(screen.getByText(new RegExp(`${Math.abs(score - previous)} points`))).toBeInTheDocument();
    const needsWork = screen.getByRole("region", { name: "Needs Review" });
    expect(needsWork).toHaveTextContent("1 question (graded 1 or 2)");
    expect(within(needsWork).getByText("Expired")).toBeInTheDocument();
    // Every review question shares one name, so only one opens at a time.
    // (jsdom doesn't close the others; browsers do.)
    const names = new Set(
      Array.from(document.querySelectorAll("details"), (d) => d.getAttribute("name")),
    );
    expect(names.size).toBe(1);
    expect([...names][0]).toBeTruthy();

    const history = getTestHistory();
    expect(history).toHaveLength(saved + 1);
    expect(history[0]).toMatchObject({ subjectId: subject.id, setId: set.id, timerSeconds: 30 });
    expect(history[0].responses[0]).toMatchObject({
      cardId: set.cards[0].id,
      question: set.cards[0].question,
      grade: 1,
      expired: true,
      clockMs: 30_000,
    });
  });

  it("retakes the test from the first question", async () => {
    const user = await render(session());
    for (let i = 0; i < set.cards.length; i++) await revealAndGrade(user, 3);

    await user.click(screen.getByRole("button", { name: "Retake Test" }));
    expect(screen.getByText(`Question 1 of ${set.cards.length}`)).toBeInTheDocument();
    expect(gradeButton(1)).toBeDisabled();
  });

  it("compares a retake with the attempt just finished", async () => {
    const user = await render(session());
    for (let i = 0; i < set.cards.length; i++) await revealAndGrade(user, 3);
    await user.click(screen.getByRole("button", { name: "Retake Test" }));
    for (let i = 0; i < set.cards.length; i++) await revealAndGrade(user, 3);

    // Same grades both times, so the same score.
    expect(screen.getByText("Same as last attempt")).toBeInTheDocument();
    const strengths = screen.getByRole("region", { name: "Strengths" });
    expect(strengths).toHaveTextContent(`${set.cards.length} questions (graded 3 or 4)`);
  });

  it("says it's the first attempt on a set with no history", async () => {
    const untested = subject.sets[1];
    expect(latestScore(getTestHistory(), untested.id)).toBeNull();
    const user = await render(`/test/${subject.id}/${untested.id}/session?timer=30`);
    for (let i = 0; i < untested.cards.length; i++) await revealAndGrade(user, 4);

    expect(screen.getByText("First attempt")).toBeInTheDocument();
    expect(screen.queryByText("vs. last attempt")).not.toBeInTheDocument();
  });

  it("links back to the set's setup page by name", async () => {
    await render(session());
    expect(screen.getByRole("link", { name: `Back to ${set.title}` })).toHaveAttribute(
      "href",
      setup,
    );
  });

  it("uses 30 seconds when the URL's timer is invalid", async () => {
    await render(`${setup}/session?timer=abc`);
    expect(screen.getByText("0:30")).toBeInTheDocument();
  });
});
