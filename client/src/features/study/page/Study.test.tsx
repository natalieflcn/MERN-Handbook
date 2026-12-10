import { describe, expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderRoutes, STUDENT } from "../../../test/renderWithProviders";
import { SUBJECTS, countCards } from "../data/mockStudyData";
import { studyRoute } from "../studyRoute";
import { GUEST_PREVIEW_COUNT } from "../components/QuestionBank";

// Uses the real mock content, so it also checks the page copes with it.
const routes = [studyRoute];

const [first, second] = SUBJECTS;
const sidebar = () => screen.getByRole("navigation", { name: "Subjects" });
const caret = (subjectName: string, action: "Show" | "Hide") =>
  within(sidebar()).getByRole("button", {
    name: `${action} ${subjectName} sets`,
  });
const subjectList = () => screen.getByRole("region", { name: "Subjects" });
const sidebarHome = () =>
  within(sidebar()).getByRole("link", {
    name: `SUBJECTS · ${SUBJECTS.length}`,
  });
const sizeText = (sets: number, questions: number) =>
  `${sets} ${sets === 1 ? "set" : "sets"} · ${questions} ${questions === 1 ? "question" : "questions"}`;

// Nothing in the sidebar is the current page, and every subject is closed.
function expectNothingSelected() {
  for (const link of within(sidebar()).getAllByRole("link")) {
    expect(link).not.toHaveAttribute("aria-current");
  }
  for (const subject of SUBJECTS) {
    expect(caret(subject.name, "Show")).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  }
}

describe("Study home (every subject)", () => {
  it("lists every subject with its description, size and links to its page", async () => {
    await renderRoutes(routes, { route: "/study" });

    expect(
      screen.getByRole("heading", { level: 1, name: "Study" }),
    ).toBeInTheDocument();
    const list = subjectList();
    expect(
      within(list).getByRole("heading", { level: 2, name: "Subjects" }),
    ).toBeInTheDocument();
    expect(
      within(list).getByText(`${SUBJECTS.length} subjects`),
    ).toBeInTheDocument();
    expect(within(list).getAllByRole("heading", { level: 3 })).toHaveLength(
      SUBJECTS.length,
    );

    for (const subject of SUBJECTS) {
      const page = `/study/${subject.id}`;
      const name = within(list).getByRole("link", { name: subject.name });
      expect(name).toHaveAttribute("href", page);
      expect(name.closest("h3")).not.toBeNull();
      expect(
        within(list).getByRole("link", { name: `Browse ${subject.name} sets` }),
      ).toHaveAttribute("href", page);
      const card = name.closest("li")!;
      expect(within(card).getByText(subject.description)).toBeInTheDocument();
      expect(
        within(card).getByText(
          sizeText(subject.sets.length, countCards(subject)),
        ),
      ).toBeInTheDocument();
    }
  });

  it("uses the singular for a subject with one set", async () => {
    const single = SUBJECTS.find((s) => s.sets.length === 1)!;
    await renderRoutes(routes, { route: "/study" });
    const card = within(subjectList())
      .getByRole("link", { name: single.name })
      .closest("li")!;
    expect(within(card).getByText(new RegExp(`^1 set · `))).toBeInTheDocument();
  });

  it("selects nothing in the sidebar and keeps every subject closed", async () => {
    await renderRoutes(routes, { route: "/study" });
    expectNothingSelected();
    // A closed subject's set links are hidden from everyone.
    expect(
      within(sidebar()).queryByRole("link", {
        name: new RegExp(first.sets[0].name),
      }),
    ).toBeNull();
  });

  it("links the sidebar's SUBJECTS header to this page, never as the current page", async () => {
    await renderRoutes(routes, { route: "/study" });
    expect(sidebarHome()).toHaveAttribute("href", "/study");
    expect(sidebarHome()).not.toHaveAttribute("aria-current");
  });

  it("caret expands and collapses a subject's sets without selecting it", async () => {
    await renderRoutes(routes, { route: "/study" });
    const user = userEvent.setup();

    await user.click(caret(second.name, "Show"));
    expect(caret(second.name, "Hide")).toHaveAttribute("aria-expanded", "true");
    expect(
      within(sidebar()).getByRole("link", {
        name: new RegExp(second.sets[0].name),
      }),
    ).toHaveAttribute("href", `/study/${second.id}/${second.sets[0].id}`);
    // Still on the list, with nothing selected.
    expect(subjectList()).toBeInTheDocument();
    expect(
      within(sidebar()).getByRole("link", { name: second.name }),
    ).not.toHaveAttribute("aria-current");

    await user.click(caret(second.name, "Hide"));
    expect(caret(second.name, "Show")).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it.each([
    ["its name", (name: string) => name],
    ["Browse", (name: string) => `Browse ${name} sets`],
  ])(
    "opens a subject's page from %s, and marks it current in the sidebar",
    async (_, label) => {
      await renderRoutes(routes, { route: "/study" });
      const user = userEvent.setup();

      await user.click(
        within(subjectList()).getByRole("link", { name: label(second.name) }),
      );
      expect(
        await screen.findByRole("heading", { level: 1, name: second.name }),
      ).toBeInTheDocument();
      expect(
        within(sidebar()).getByRole("link", { name: second.name }),
      ).toHaveAttribute("aria-current", "page");
      expect(
        within(sidebar()).getByRole("link", { name: first.name }),
      ).not.toHaveAttribute("aria-current");
      expect(caret(second.name, "Hide")).toHaveAttribute(
        "aria-expanded",
        "true",
      );
      expect(caret(first.name, "Show")).toHaveAttribute(
        "aria-expanded",
        "false",
      );
    },
  );

  it("tells guests their session won't be saved", async () => {
    await renderRoutes(routes, { route: "/study" });
    expect(screen.getByText(/Studying as a guest/)).toBeInTheDocument();
  });

  it("doesn't tell signed-in students they're studying as a guest", async () => {
    await renderRoutes(routes, { route: "/study", user: STUDENT });
    expect(screen.queryByText(/Studying as a guest/)).not.toBeInTheDocument();
  });

  it("tells students their test scores set the pace, and guests not", async () => {
    await renderRoutes(routes, { route: "/study", user: STUDENT });
    expect(
      screen.getByText(/Your latest test on that set sets the pace/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Every card starts at the same pace/),
    ).toBeInTheDocument();
  });

  it("gives guests the plain description, since their cards always start even", async () => {
    await renderRoutes(routes, { route: "/study" });
    expect(
      screen.getByText(/The cards you struggle with come back sooner/),
    ).toBeInTheDocument();
    expect(screen.queryByText(/sets the pace/)).not.toBeInTheDocument();
  });
});

describe("Study subject page (set picker)", () => {
  it("names the subject in the h1, with its description and size, instead of the Study intro", async () => {
    await renderRoutes(routes, { route: `/study/${second.id}` });

    const header = screen
      .getByRole("heading", { level: 1, name: second.name })
      .closest("header")!;
    expect(
      within(header).getByRole("link", { name: "All Subjects" }),
    ).toHaveAttribute("href", "/study");
    expect(within(header).getByText(second.description)).toBeInTheDocument();
    expect(
      within(header).getByText(
        sizeText(second.sets.length, countCards(second)),
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Study" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/Pick a set and grade yourself/),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Subjects" }),
    ).not.toBeInTheDocument();
  });

  it("opens only that subject in the sidebar and marks it current", async () => {
    await renderRoutes(routes, { route: `/study/${second.id}` });
    expect(
      within(sidebar()).getByRole("link", { name: second.name }),
    ).toHaveAttribute("aria-current", "page");
    expect(caret(second.name, "Hide")).toHaveAttribute("aria-expanded", "true");
    for (const other of SUBJECTS.filter((s) => s.id !== second.id)) {
      expect(caret(other.name, "Show")).toHaveAttribute(
        "aria-expanded",
        "false",
      );
    }
    expect(sidebarHome()).not.toHaveAttribute("aria-current");
  });

  it("switches subject from the sidebar", async () => {
    await renderRoutes(routes, { route: `/study/${first.id}` });
    const user = userEvent.setup();
    const subjectLink = (name: string) =>
      within(sidebar()).getByRole("link", { name });

    expect(subjectLink(second.name)).toHaveAttribute(
      "href",
      `/study/${second.id}`,
    );
    await user.click(subjectLink(second.name));
    expect(
      await screen.findByRole("heading", { level: 1, name: second.name }),
    ).toBeInTheDocument();
    expect(subjectLink(second.name)).toHaveAttribute("aria-current", "page");
    expect(subjectLink(first.name)).not.toHaveAttribute("aria-current");
    expect(caret(second.name, "Hide")).toHaveAttribute("aria-expanded", "true");
  });

  it("links every set's title, Browse and Study buttons", async () => {
    await renderRoutes(routes, { route: `/study/${first.id}` });
    for (const set of first.sets) {
      const overview = `/study/${first.id}/${set.id}`;
      expect(screen.getByRole("link", { name: set.name })).toHaveAttribute(
        "href",
        overview,
      );
      expect(
        screen.getByRole("link", { name: `Browse ${set.name}` }),
      ).toHaveAttribute("href", overview);
      expect(
        screen.getByRole("link", { name: `Study ${set.name}` }),
      ).toHaveAttribute("href", `${overview}/session`);
    }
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
      await renderRoutes(routes, { route: `/study/${second.id}` });
      const user = userEvent.setup();

      await user.click(link());
      expect(
        await screen.findByRole("heading", { level: 1, name: "Study" }),
      ).toBeInTheDocument();
      expect(subjectList()).toBeInTheDocument();
      for (const l of within(sidebar()).getAllByRole("link")) {
        expect(l).not.toHaveAttribute("aria-current");
      }
      // The layout stays mounted, so the subject the user had open stays open.
      expect(caret(second.name, "Hide")).toHaveAttribute(
        "aria-expanded",
        "true",
      );
    },
  );

  it("shows the not-found page for an unknown subject, beside the sidebar", async () => {
    await renderRoutes(routes, { route: "/study/nope" });
    expect(
      screen.getByRole("heading", { level: 1, name: "Not Found" }),
    ).toBeInTheDocument();
    expect(screen.getByText("This subject doesn't exist.")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Back to all subjects" }),
    ).toHaveAttribute("href", "/study");
    // The sidebar stays, with nothing highlighted and nothing opened.
    for (const link of within(sidebar()).getAllByRole("link")) {
      expect(link).not.toHaveAttribute("aria-current");
    }
    for (const subject of SUBJECTS) {
      expect(caret(subject.name, "Show")).toHaveAttribute(
        "aria-expanded",
        "false",
      );
    }
  });

  it("starts a session from a set's Study button", async () => {
    await renderRoutes(routes, { route: `/study/${first.id}` });
    const user = userEvent.setup();
    const set = first.sets[0];

    await user.click(screen.getByRole("link", { name: `Study ${set.name}` }));
    expect(
      await screen.findByRole("heading", { level: 1, name: set.name }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        `${set.cards.length} of ${set.cards.length} cards remaining`,
      ),
    ).toBeInTheDocument();
  });
});

// A set with more cards than guests are shown, so the preview limit shows.
const big = SUBJECTS.flatMap((subject) =>
  subject.sets.map((set) => ({ subject, set })),
).find(({ set }) => set.cards.length > GUEST_PREVIEW_COUNT)!;
const overviewUrl = `/study/${big.subject.id}/${big.set.id}`;

describe("set overview", () => {
  it("opens from the sidebar and highlights the set there", async () => {
    await renderRoutes(routes, { route: `/study/${big.subject.id}` });
    const user = userEvent.setup();

    await user.click(
      within(sidebar()).getByRole("link", { name: new RegExp(big.set.name) }),
    );
    expect(
      await screen.findByRole("heading", { level: 1, name: big.set.name }),
    ).toBeInTheDocument();
    expect(
      within(sidebar()).getByRole("link", { name: new RegExp(big.set.name) }),
    ).toHaveAttribute("aria-current", "page");
    // Its subject is still marked, as part of where you are.
    expect(
      within(sidebar()).getByRole("link", { name: big.subject.name }),
    ).toHaveAttribute("aria-current", "true");
  });

  it("shows the set's subject, description, question count and a Start button", async () => {
    await renderRoutes(routes, { route: overviewUrl });
    const main = () =>
      screen.getByRole("heading", { level: 1 }).closest("header")!;

    expect(
      within(main()).getByRole("link", { name: `Back to ${big.subject.name}` }),
    ).toHaveAttribute("href", `/study/${big.subject.id}`);
    expect(within(main()).getByText(big.set.description)).toBeInTheDocument();
    expect(
      within(main()).getByText(`${big.set.cards.length} questions`),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Start studying" }),
    ).toHaveAttribute("href", `${overviewUrl}/session`);
  });

  it("shows signed-in students every question and answer, with no sign-up prompt", async () => {
    await renderRoutes(routes, { route: overviewUrl, user: STUDENT });

    for (const card of big.set.cards) {
      expect(screen.getByText(card.question)).toBeInTheDocument();
      expect(screen.getByText(card.answer)).toBeInTheDocument();
    }
    expect(
      screen.queryByRole("link", { name: "Create an account" }),
    ).not.toBeInTheDocument();
  });

  it("shows guests only the first few cards, blurred and unreachable, under a sign-up prompt", async () => {
    await renderRoutes(routes, { route: overviewUrl });

    const shown = big.set.cards.slice(0, GUEST_PREVIEW_COUNT);
    for (const card of shown) {
      // inert: skipped by screen readers and can't be focused.
      expect(screen.getByText(card.question).closest("[inert]")).not.toBeNull();
    }
    for (const card of big.set.cards.slice(GUEST_PREVIEW_COUNT)) {
      expect(screen.queryByText(card.question)).not.toBeInTheDocument();
    }
    expect(
      screen.getByRole("link", { name: "Create an account" }),
    ).toHaveAttribute("href", "/signup");
  });

  it("starts a session from Start Studying", async () => {
    await renderRoutes(routes, { route: overviewUrl });
    const user = userEvent.setup();

    await user.click(screen.getByRole("link", { name: "Start studying" }));
    const n = big.set.cards.length;
    expect(
      await screen.findByText(`${n} of ${n} cards remaining`),
    ).toBeInTheDocument();
  });

  it("shows the not-found page for a set that isn't in that subject", async () => {
    await renderRoutes(routes, { route: `/study/${big.subject.id}/nope` });
    expect(
      screen.getByRole("heading", { level: 1, name: "Not Found" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: `Back to ${big.subject.name} sets` }),
    ).toBeInTheDocument();
    // The sidebar stays: the subject is highlighted, none of its sets are.
    expect(
      within(sidebar()).getByRole("link", { name: big.subject.name }),
    ).toHaveAttribute("aria-current");
    for (const set of big.subject.sets) {
      expect(
        within(sidebar()).getByRole("link", { name: new RegExp(set.name) }),
      ).not.toHaveAttribute("aria-current");
    }
  });
});

describe("sidebar set links", () => {
  it("are named by the set and its question count, with one space between", async () => {
    await renderRoutes(routes, { route: "/study/javascript" });
    expect(
      within(sidebar()).getByRole("link", { name: "Closures 4 questions" }),
    ).toHaveAttribute("href", "/study/javascript/js-closures");
  });

  it("name every set of the subject like that", async () => {
    await renderRoutes(routes, { route: "/study/javascript" });
    for (const set of SUBJECTS[0].sets) {
      expect(
        within(sidebar()).getByRole("link", {
          name: `${set.name} ${set.cards.length} questions`,
        }),
      ).toBeInTheDocument();
    }
  });
});
