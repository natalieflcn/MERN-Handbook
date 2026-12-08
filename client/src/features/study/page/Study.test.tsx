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
  within(sidebar()).getByRole("button", { name: `${action} ${subjectName} sets` });

describe("Study page (set picker)", () => {
  it("shows the first subject and its sets by default", async () => {
    await renderRoutes(routes, { route: "/study" });

    expect(screen.getByRole("heading", { level: 2, name: first.name })).toBeInTheDocument();
    const s = first.sets.length;
    expect(
      screen.getByText(`${s} ${s === 1 ? "set" : "sets"} · ${countCards(first)} questions`),
    ).toBeInTheDocument();
    for (const set of first.sets) {
      expect(screen.getByRole("link", { name: `Study ${set.title}` })).toHaveAttribute(
        "href",
        `/study/${first.id}/${set.id}/session`,
      );
    }
  });

  it("opens only the selected subject in the sidebar at first", async () => {
    await renderRoutes(routes, { route: "/study" });

    expect(caret(first.name, "Hide")).toHaveAttribute("aria-expanded", "true");
    expect(caret(second.name, "Show")).toHaveAttribute("aria-expanded", "false");
    // A collapsed subject's set links are hidden from everyone.
    const hiddenSet = second.sets[0].title;
    expect(within(sidebar()).queryByRole("link", { name: new RegExp(hiddenSet) })).toBeNull();
  });

  it("caret expands and collapses a subject's sets without selecting it", async () => {
    await renderRoutes(routes, { route: "/study" });
    const user = userEvent.setup();

    await user.click(caret(second.name, "Show"));
    expect(caret(second.name, "Hide")).toHaveAttribute("aria-expanded", "true");
    expect(
      within(sidebar()).getByRole("link", { name: new RegExp(second.sets[0].title) }),
    ).toHaveAttribute("href", `/study/${second.id}/${second.sets[0].id}`);
    // Still showing the first subject's sets.
    expect(screen.getByRole("heading", { level: 2, name: first.name })).toBeInTheDocument();

    await user.click(caret(second.name, "Hide"));
    expect(caret(second.name, "Show")).toHaveAttribute("aria-expanded", "false");
  });

  it("selecting a subject shows its sets and opens it in the sidebar", async () => {
    await renderRoutes(routes, { route: "/study" });
    const user = userEvent.setup();
    const subjectLink = (name: string) => within(sidebar()).getByRole("link", { name });

    expect(subjectLink(second.name)).toHaveAttribute("href", `/study/${second.id}`);
    await user.click(subjectLink(second.name));
    expect(
      await screen.findByRole("heading", { level: 2, name: second.name }),
    ).toBeInTheDocument();
    expect(subjectLink(second.name)).toHaveAttribute("aria-current", "page");
    expect(subjectLink(first.name)).not.toHaveAttribute("aria-current");
    expect(caret(second.name, "Hide")).toHaveAttribute("aria-expanded", "true");
  });

  it("shows the subject named in the URL", async () => {
    await renderRoutes(routes, { route: `/study/${second.id}` });
    expect(screen.getByRole("heading", { level: 2, name: second.name })).toBeInTheDocument();
    expect(caret(second.name, "Hide")).toHaveAttribute("aria-expanded", "true");
  });

  it("shows the not-found page for an unknown subject, beside the sidebar", async () => {
    await renderRoutes(routes, { route: "/study/nope" });
    expect(screen.getByRole("heading", { level: 1, name: "Not found" })).toBeInTheDocument();
    expect(screen.getByText("This subject doesn't exist.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to all subjects" })).toHaveAttribute(
      "href",
      "/study",
    );
    // The sidebar stays, with nothing highlighted and nothing opened.
    for (const link of within(sidebar()).getAllByRole("link")) {
      expect(link).not.toHaveAttribute("aria-current");
    }
    for (const subject of SUBJECTS) {
      expect(caret(subject.name, "Show")).toHaveAttribute("aria-expanded", "false");
    }
  });

  it("links every set's title and Browse button to its overview", async () => {
    await renderRoutes(routes, { route: "/study" });
    const list = screen.getByRole("heading", { level: 2, name: first.name }).closest("section")!;
    for (const set of first.sets) {
      const overview = `/study/${first.id}/${set.id}`;
      expect(within(list).getByRole("link", { name: set.title })).toHaveAttribute(
        "href",
        overview,
      );
      expect(within(list).getByRole("link", { name: `Browse ${set.title}` })).toHaveAttribute(
        "href",
        overview,
      );
    }
  });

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
    expect(screen.getByText(/Your latest test on that set sets the pace/)).toBeInTheDocument();
    expect(screen.getByText(/Every card starts at the same pace/)).toBeInTheDocument();
  });

  it("gives guests the plain description, since their cards always start even", async () => {
    await renderRoutes(routes, { route: "/study" });
    expect(screen.getByText(/The cards you struggle with come back sooner/)).toBeInTheDocument();
    expect(screen.queryByText(/sets the pace/)).not.toBeInTheDocument();
  });

  it("starts a session from a set's Study button", async () => {
    await renderRoutes(routes, { route: "/study" });
    const user = userEvent.setup();
    const set = first.sets[0];

    await user.click(screen.getByRole("link", { name: `Study ${set.title}` }));
    expect(
      await screen.findByRole("heading", { level: 1, name: set.title }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(`${set.cards.length} of ${set.cards.length} cards remaining`),
    ).toBeInTheDocument();
  });
});

// A set with more cards than guests are shown, so the preview limit shows.
const big = SUBJECTS.flatMap((subject) => subject.sets.map((set) => ({ subject, set }))).find(
  ({ set }) => set.cards.length > GUEST_PREVIEW_COUNT,
)!;
const overviewUrl = `/study/${big.subject.id}/${big.set.id}`;

describe("set overview", () => {
  it("opens from the sidebar and highlights the set there", async () => {
    await renderRoutes(routes, { route: `/study/${big.subject.id}` });
    const user = userEvent.setup();

    await user.click(within(sidebar()).getByRole("link", { name: new RegExp(big.set.title) }));
    expect(
      await screen.findByRole("heading", { level: 1, name: big.set.title }),
    ).toBeInTheDocument();
    expect(
      within(sidebar()).getByRole("link", { name: new RegExp(big.set.title) }),
    ).toHaveAttribute("aria-current", "page");
    // Its subject is still marked, as part of where you are.
    expect(within(sidebar()).getByRole("link", { name: big.subject.name })).toHaveAttribute(
      "aria-current",
      "true",
    );
  });

  it("shows the set's subject, description, question count and a Start button", async () => {
    await renderRoutes(routes, { route: overviewUrl });
    const main = () => screen.getByRole("heading", { level: 1 }).closest("header")!;

    expect(
      within(main()).getByRole("link", { name: `Back to ${big.subject.name}` }),
    ).toHaveAttribute(
      "href",
      `/study/${big.subject.id}`,
    );
    expect(within(main()).getByText(big.set.description)).toBeInTheDocument();
    expect(within(main()).getByText(`${big.set.cards.length} questions`)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Start Studying" })).toHaveAttribute(
      "href",
      `${overviewUrl}/session`,
    );
  });

  it("shows signed-in students every question and answer, with no sign-up prompt", async () => {
    await renderRoutes(routes, { route: overviewUrl, user: STUDENT });

    for (const card of big.set.cards) {
      expect(screen.getByText(card.question)).toBeInTheDocument();
      expect(screen.getByText(card.answer)).toBeInTheDocument();
    }
    expect(screen.queryByRole("link", { name: "Create an account" })).not.toBeInTheDocument();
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
    expect(screen.getByRole("link", { name: "Create an account" })).toHaveAttribute(
      "href",
      "/signup",
    );
  });

  it("starts a session from Start Studying", async () => {
    await renderRoutes(routes, { route: overviewUrl });
    const user = userEvent.setup();

    await user.click(screen.getByRole("link", { name: "Start Studying" }));
    const n = big.set.cards.length;
    expect(await screen.findByText(`${n} of ${n} cards remaining`)).toBeInTheDocument();
  });

  it("shows the not-found page for a set that isn't in that subject", async () => {
    await renderRoutes(routes, { route: `/study/${big.subject.id}/nope` });
    expect(screen.getByRole("heading", { level: 1, name: "Not found" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: `Back to ${big.subject.name} sets` })).toBeInTheDocument();
    // The sidebar stays: the subject is highlighted, none of its sets are.
    expect(within(sidebar()).getByRole("link", { name: big.subject.name })).toHaveAttribute(
      "aria-current",
    );
    for (const set of big.subject.sets) {
      expect(
        within(sidebar()).getByRole("link", { name: new RegExp(set.title) }),
      ).not.toHaveAttribute("aria-current");
    }
  });
});
