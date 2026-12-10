import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderRoutes, STUDENT } from "../../../test/renderWithProviders";
import { SUBJECTS } from "../../study/data/mockStudyData";
import { testRoute } from "../testRoute";
import { getTestHistory } from "../data/testHistory";
import {
  ATTEMPTS_PER_PAGE,
  getAttempts,
  getTrackRecord,
  latestScore,
} from "../trackRecord";
import { GRADE_OPTIONS } from "../../study/grades";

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
const reveal = () => screen.getByRole("button", { name: "Reveal answer" });

async function revealAndGrade(
  user: ReturnType<typeof userEvent.setup>,
  grade: number,
) {
  await user.click(reveal());
  await user.click(gradeButton(grade));
}

const subjectList = () => screen.getByRole("region", { name: "Subjects" });
const sidebarHome = () =>
  within(sidebar()).getByRole("link", {
    name: `SUBJECTS · ${SUBJECTS.length}`,
  });
const RULES = [
  /The timer pauses as soon as you reveal the answer/,
  /If the timer runs out before you reveal the answer, the question expires and scores 0%/,
  /Your grades calculate your test score, which is saved to your track record/,
];

describe("test home (every subject)", () => {
  it("lists every subject, linking to its Test page, with its size", async () => {
    await render("/test");
    expect(
      screen.getByRole("heading", { level: 1, name: "Test" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Every card in a set, shuffled, one at a time/),
    ).toBeInTheDocument();
    const list = subjectList();
    expect(
      within(list).getByRole("heading", { level: 2, name: "Subjects" }),
    ).toBeInTheDocument();
    expect(
      within(list).getByText(`${SUBJECTS.length} subjects`),
    ).toBeInTheDocument();

    for (const s of SUBJECTS) {
      const page = `/test/${s.id}`;
      const name = within(list).getByRole("link", { name: s.name });
      expect(name).toHaveAttribute("href", page);
      expect(
        within(list).getByRole("link", { name: `Browse ${s.name} sets` }),
      ).toHaveAttribute("href", page);
      const sets = s.sets.length;
      const questions = s.sets.reduce((n, x) => n + x.cards.length, 0);
      expect(
        within(name.closest("li")!).getByText(
          `${sets} ${sets === 1 ? "set" : "sets"} · ${questions} questions`,
        ),
      ).toBeInTheDocument();
    }
  });

  it("shows how a test works, as a list of three rules", async () => {
    await render("/test");
    const header = screen
      .getByRole("heading", { level: 1, name: "Test" })
      .closest("header")!;
    const rules = within(header).getAllByRole("listitem");
    expect(rules).toHaveLength(RULES.length);
    RULES.forEach((rule, i) => expect(rules[i]).toHaveTextContent(rule));
  });

  it("doesn't repeat the rules on a set's setup page", async () => {
    await render(setup);
    expect(
      screen.getByRole("heading", { level: 1, name: set.title }),
    ).toBeInTheDocument();
    for (const rule of RULES) {
      expect(screen.queryByText(rule)).not.toBeInTheDocument();
    }
  });

  it("selects nothing in the sidebar and keeps every subject closed", async () => {
    await render("/test");
    for (const link of within(sidebar()).getAllByRole("link")) {
      expect(link).not.toHaveAttribute("aria-current");
    }
    for (const s of SUBJECTS) {
      expect(
        within(sidebar()).getByRole("button", { name: `Show ${s.name} sets` }),
      ).toHaveAttribute("aria-expanded", "false");
    }
    expect(sidebarHome()).toHaveAttribute("href", "/test");
  });

  it("opens a subject from Browse, and marks it current in the sidebar", async () => {
    const user = await render("/test");
    await user.click(
      screen.getByRole("link", { name: `Browse ${subject.name} sets` }),
    );
    expect(
      await screen.findByRole("heading", { level: 1, name: subject.name }),
    ).toBeInTheDocument();
    expect(
      within(sidebar()).getByRole("link", { name: subject.name }),
    ).toHaveAttribute("aria-current", "page");
    expect(
      within(sidebar()).getByRole("button", {
        name: `Hide ${subject.name} sets`,
      }),
    ).toHaveAttribute("aria-expanded", "true");
  });

  it.each([
    [
      "the All Subjects link",
      () => screen.getByRole("link", { name: "All Subjects" }),
    ],
    ["the sidebar's SUBJECTS header", sidebarHome],
  ])(
    "goes back to every subject from %s, with nothing current in the sidebar",
    async (_, link) => {
      const user = await render(`/test/${subject.id}`);
      expect(link()).toHaveAttribute("href", "/test");
      await user.click(link());
      expect(
        await screen.findByRole("heading", { level: 1, name: "Test" }),
      ).toBeInTheDocument();
      expect(subjectList()).toBeInTheDocument();
      for (const l of within(sidebar()).getAllByRole("link")) {
        expect(l).not.toHaveAttribute("aria-current");
      }
    },
  );

  it("shows the not-found page for an unknown subject, linking back to every subject", async () => {
    await render("/test/nope");
    expect(
      screen.getByRole("heading", { level: 1, name: "Not Found" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Back to all subjects" }),
    ).toHaveAttribute("href", "/test");
  });
});

describe("test picker and setup", () => {
  it("names the subject in the h1 instead of the Test intro", async () => {
    await render(`/test/${subject.id}`);
    const header = screen
      .getByRole("heading", { level: 1, name: subject.name })
      .closest("header")!;
    expect(within(header).getByText(subject.description)).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Test" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Subjects" }),
    ).not.toBeInTheDocument();
  });

  it("lists the subject's sets, each linking to its test setup", async () => {
    await render(`/test/${subject.id}`);
    expect(
      screen.getByRole("heading", { level: 1, name: subject.name }),
    ).toBeInTheDocument();
    for (const s of subject.sets) {
      expect(
        screen.getByRole("link", { name: `Test ${s.title}` }),
      ).toHaveAttribute("href", `/test/${subject.id}/${s.id}`);
    }
    // The shared sidebar links stay under /test.
    expect(
      within(sidebar()).getByRole("link", { name: subject.name }),
    ).toHaveAttribute("href", `/test/${subject.id}`);
  });

  it("starts with 30 seconds selected, and Begin starts the test with it", async () => {
    const user = await render(setup);
    expect(
      screen.getByRole("heading", { level: 1, name: set.title }),
    ).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "30s" })).toBeChecked();

    await user.click(screen.getByRole("radio", { name: "60s" }));
    await user.click(screen.getByRole("button", { name: "Begin" }));

    expect(
      await screen.findByText(`Question 1 of ${set.cards.length}`),
    ).toBeInTheDocument();
    expect(screen.getByText("1:00")).toBeInTheDocument();
  });

  it("accepts a custom duration, and rejects one out of range", async () => {
    const user = await render(setup);
    const custom = screen.getByRole("spinbutton", {
      name: "Custom seconds per question",
    });

    await user.type(custom, "5");
    // Typing chooses the custom time: no preset stays checked.
    expect(screen.getByRole("radio", { name: "30s" })).not.toBeChecked();
    await user.click(screen.getByRole("button", { name: "Begin" }));
    expect(
      screen.getByText(/whole number of seconds from 10 to 300/),
    ).toBeInTheDocument();
    expect(custom).toHaveAttribute("aria-invalid", "true");
    expect(custom).toHaveFocus();

    await user.clear(custom);
    await user.type(custom, "45");
    await user.click(screen.getByRole("button", { name: "Begin" }));
    expect(await screen.findByText("0:45")).toBeInTheDocument();
  });

  it("clears the custom time when a preset is picked", async () => {
    const user = await render(setup);
    const custom = screen.getByRole("spinbutton", {
      name: "Custom seconds per question",
    });
    await user.type(custom, "45");
    await user.click(screen.getByRole("radio", { name: "90s" }));
    expect(custom).toHaveValue(null);
    expect(screen.getByRole("radio", { name: "90s" })).toBeChecked();
  });

  it("shows the track record for a set that has been tested", async () => {
    const record = getTrackRecord(getTestHistory(), set.id)!;
    await render(setup);
    const panel = screen.getByRole("region", { name: "Track Record" });
    expect(
      within(panel).getByText(new RegExp(`${record.attempts} attempts`)),
    ).toBeInTheDocument();
    expect(within(panel).getByText("Latest Score")).toBeInTheDocument();
    expect(
      within(panel).queryByText("No Attempts Yet"),
    ).not.toBeInTheDocument();
  });

  it("asks for a first attempt on a set that has never been tested", async () => {
    const untested = subject.sets[1];
    expect(getTrackRecord(getTestHistory(), untested.id)).toBeNull();
    await render(`/test/${subject.id}/${untested.id}`);
    const panel = screen.getByRole("region", { name: "Track Record" });
    expect(within(panel).getByText("No Attempts Yet")).toBeInTheDocument();
  });

  it("lists the newest ten attempts, and fetches the next page from its button", async () => {
    const attempts = getAttempts(getTestHistory(), set.id);
    expect(attempts.length).toBeGreaterThan(ATTEMPTS_PER_PAGE); // the seed has two pages
    const user = await render(setup);
    const history = screen.getByRole("region", { name: "Test History" });
    const rows = () => within(history).getAllByRole("row").slice(1); // skip the header row

    expect(history).toHaveTextContent(`${attempts.length} Total Attempts`);
    expect(history).toHaveTextContent(`Showing 1 – ${ATTEMPTS_PER_PAGE}`);
    expect(rows()).toHaveLength(ATTEMPTS_PER_PAGE);
    rows().forEach((row, i) => {
      expect(row).toHaveTextContent(`${attempts[i].score}%`);
      expect(row).toHaveTextContent(
        `${attempts[i].expired} of ${attempts[i].total}`,
      );
    });

    const pages = within(history).getByRole("navigation", {
      name: "Test history pages",
    });
    expect(
      within(pages).getByRole("button", { name: "Page 1" }),
    ).toHaveAttribute("aria-current", "page");
    expect(
      within(pages).getByRole("button", { name: "Previous" }),
    ).toHaveAttribute("aria-disabled", "true");
    expect(within(pages).getByRole("button", { name: "Next" })).toHaveAttribute(
      "data-page",
      "2",
    );

    await user.click(within(pages).getByRole("button", { name: "Next" }));
    expect(
      await within(history).findByText(
        `Showing ${ATTEMPTS_PER_PAGE + 1} – ${attempts.length}`,
      ),
    ).toBeInTheDocument();
    expect(rows()).toHaveLength(attempts.length - ATTEMPTS_PER_PAGE);
    // The oldest attempt has nothing to compare with.
    expect(rows()[rows().length - 1]).toHaveTextContent("First");
    expect(
      within(pages).getByRole("button", { name: "Page 2" }),
    ).toHaveAttribute("aria-current", "page");
    expect(within(pages).getByRole("button", { name: "Next" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("says where attempts will appear when there are none", async () => {
    const untested = subject.sets[1];
    await render(`/test/${subject.id}/${untested.id}`);
    const history = screen.getByRole("region", { name: "Test History" });
    expect(within(history).queryByRole("table")).not.toBeInTheDocument();
    expect(history).toHaveTextContent(
      "Every attempt at this set will be listed here",
    );
  });

  it("names each Results button after its attempt's date and time, with a space", async () => {
    await render(setup);
    const buttons = screen.getAllByRole("button", { name: /^Results/ });
    expect(buttons.length).toBeGreaterThan(0);
    for (const button of buttons) {
      expect(button).toHaveAccessibleName(
        /^Results from [A-Z][a-z]{2} \d{1,2}, \d{4}, \d{1,2}:\d{2} [AP]M$/,
      );
    }
  });

  it("opens an attempt's questions grouped worst first, without answers", async () => {
    // The newest attempt at the set, with its questions.
    const latest = getTestHistory().find((t) => t.setId === set.id)!;
    type Response = (typeof latest.responses)[number];
    const user = await render(setup);
    // Closed dialogs are empty until opened.
    expect(
      screen.queryByText(latest.responses[0].question),
    ).not.toBeInTheDocument();

    await user.click(screen.getAllByRole("button", { name: /^Results/ })[0]);
    const dialog = screen.getByRole("dialog", { name: /^Results from/ });
    // The full date, e.g. "Results from December 5th, 2026 at 11:14 AM".
    expect(within(dialog).getByRole("heading", { level: 2 })).toHaveTextContent(
      /^Results from [A-Z][a-z]+ \d{1,2}(st|nd|rd|th), \d{4} at \d{1,2}:\d{2} [AP]M$/,
    );
    // A spinner while the questions are fetched.
    expect(within(dialog).getByRole("status")).toHaveTextContent("Loading");

    // Expired first, then grades 1 to 4, leaving out empty groups.
    const groups = [
      { title: "Expired", has: (r: Response) => r.expired },
      ...GRADE_OPTIONS.map((g) => ({
        title: g.label,
        has: (r: Response) => !r.expired && r.grade === g.value,
      })),
    ].filter((g) => latest.responses.some(g.has));
    const headings = await within(dialog).findAllByRole("heading", {
      level: 3,
    });
    expect(within(dialog).queryByRole("status")).not.toBeInTheDocument();
    expect(headings).toHaveLength(groups.length);
    headings.forEach((h, i) => expect(h).toHaveTextContent(groups[i].title));

    for (const r of latest.responses) {
      expect(within(dialog).getAllByText(r.question).length).toBeGreaterThan(0);
    }
    expect(
      within(dialog).queryByText(latest.responses[0].answer),
    ).not.toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(
      screen.queryByText(latest.responses[0].question),
    ).not.toBeInTheDocument();

    // Reopening shows the questions straight away, without fetching again.
    await user.click(screen.getAllByRole("button", { name: /^Results/ })[0]);
    expect(within(dialog).queryByRole("status")).not.toBeInTheDocument();
    expect(
      within(dialog).getAllByText(latest.responses[0].question).length,
    ).toBeGreaterThan(0);
  });

  it.each(["Track Record", "Test History"])(
    "explains the scoring scale in a dialog from the %s title",
    async (panelName) => {
      const user = await render(setup);
      const panel = screen.getByRole("region", { name: panelName });
      await user.click(
        within(panel).getByRole("button", { name: "How are Tests Scored?" }),
      );
      const dialog = screen.getByRole("dialog", {
        name: "How are Tests Scored?",
      });
      expect(within(dialog).getByText("Expired")).toBeInTheDocument();
      expect(within(dialog).getByText("0%")).toBeInTheDocument();

      await user.click(within(dialog).getByRole("button", { name: "Close" }));
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    },
  );

  it("shows the not-found page, beside the sidebar, for an unknown set", async () => {
    await render(`/test/${subject.id}/nope`);
    expect(
      screen.getByRole("heading", { level: 1, name: "Not Found" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: `Back to ${subject.name} sets` }),
    ).toHaveAttribute("href", `/test/${subject.id}`);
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
    expect(
      screen.queryByText("Returns for review soonest"),
    ).not.toBeInTheDocument();
  });

  it("expires the question and moves on when time runs out, and says so", async () => {
    await render(session());
    act(() => vi.advanceTimersByTime(30_000));

    expect(screen.getByText(set.cards[1].question)).toBeInTheDocument();
    expect(
      screen.getByText(`Question 2 of ${set.cards.length}`),
    ).toBeInTheDocument();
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

    expect(
      screen.getByRole("heading", { level: 2, name: "Test Complete" }),
    ).toHaveFocus();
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
    expect(
      screen.getByText(new RegExp(`${Math.abs(score - previous)} points`)),
    ).toBeInTheDocument();
    const needsWork = screen.getByRole("region", { name: "Needs Review" });
    expect(needsWork).toHaveTextContent("1 question (graded 1 or 2)");
    expect(within(needsWork).getByText("Expired")).toBeInTheDocument();
    // Every review question shares one name, so only one opens at a time.
    // (jsdom doesn't close the others; browsers do.)
    const names = new Set(
      Array.from(document.querySelectorAll("details"), (d) =>
        d.getAttribute("name"),
      ),
    );
    expect(names.size).toBe(1);
    expect([...names][0]).toBeTruthy();

    const history = getTestHistory();
    expect(history).toHaveLength(saved + 1);
    expect(history[0]).toMatchObject({
      subjectId: subject.id,
      setId: set.id,
      timerSeconds: 30,
    });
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

    await user.click(screen.getByRole("button", { name: "Retake test" }));
    expect(
      screen.getByText(`Question 1 of ${set.cards.length}`),
    ).toBeInTheDocument();
    expect(gradeButton(1)).toBeDisabled();
  });

  it("compares a retake with the attempt just finished", async () => {
    const user = await render(session());
    for (let i = 0; i < set.cards.length; i++) await revealAndGrade(user, 3);
    await user.click(screen.getByRole("button", { name: "Retake test" }));
    for (let i = 0; i < set.cards.length; i++) await revealAndGrade(user, 3);

    // Same grades both times, so the same score.
    expect(screen.getByText("Same as last attempt")).toBeInTheDocument();
    const strengths = screen.getByRole("region", { name: "Strengths" });
    expect(strengths).toHaveTextContent(
      `${set.cards.length} questions (graded 3 or 4)`,
    );
  });

  it("leaves out Needs Review when every question is graded 3 or 4", async () => {
    const user = await render(session());
    for (let i = 0; i < set.cards.length; i++) await revealAndGrade(user, 4);

    expect(
      screen.getByRole("heading", { level: 2, name: "Test Complete" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Needs Review" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Needs Review" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Strengths" })).toHaveTextContent(
      `${set.cards.length} questions (graded 3 or 4)`,
    );
  });

  it("leaves out Strengths when every question is graded 1 or 2 or expires", async () => {
    const user = await render(session());
    // Question 1 expires; the rest are graded 1 or 2.
    act(() => vi.advanceTimersByTime(30_000));
    for (let i = 1; i < set.cards.length; i++) {
      await revealAndGrade(user, i % 2 === 0 ? 1 : 2);
    }

    expect(
      screen.getByRole("heading", { level: 2, name: "Test Complete" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Strengths" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Strengths" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "Needs Review" }),
    ).toHaveTextContent(`${set.cards.length} questions (graded 1 or 2)`);
  });

  it("says it's the first attempt on a set with no history", async () => {
    const untested = subject.sets[1];
    expect(latestScore(getTestHistory(), untested.id)).toBeNull();
    const user = await render(
      `/test/${subject.id}/${untested.id}/session?timer=30`,
    );
    for (let i = 0; i < untested.cards.length; i++)
      await revealAndGrade(user, 4);

    expect(screen.getByText("First attempt")).toBeInTheDocument();
    expect(screen.queryByText("vs. last attempt")).not.toBeInTheDocument();
  });

  it("links back to the set's setup page by name", async () => {
    await render(session());
    expect(
      screen.getByRole("link", { name: `Back to ${set.title}` }),
    ).toHaveAttribute("href", setup);
  });

  it("asks before leaving mid-test, and stays if the user cancels", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    const user = await render(session());

    await user.click(
      screen.getByRole("link", { name: `Back to ${set.title}` }),
    );
    expect(confirm).toHaveBeenCalledWith(
      "End this session? Your peformance during this test won't be saved.",
    );
    expect(reveal()).toBeInTheDocument();
  });

  it("leaves mid-test when the user confirms", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const user = await render(session());

    await user.click(
      screen.getByRole("link", { name: `Back to ${set.title}` }),
    );
    expect(
      await screen.findByRole("button", { name: "Begin" }),
    ).toBeInTheDocument();
  });

  it("leaves without asking once the results show", async () => {
    const confirm = vi.spyOn(window, "confirm");
    const user = await render(session());
    for (let i = 0; i < set.cards.length; i++) await revealAndGrade(user, 4);

    await user.click(
      screen.getByRole("link", { name: `Back to ${set.title}` }),
    );
    expect(confirm).not.toHaveBeenCalled();
  });

  it("uses 30 seconds when the URL's timer is invalid", async () => {
    await render(`${setup}/session?timer=abc`);
    expect(screen.getByText("0:30")).toBeInTheDocument();
  });
});
