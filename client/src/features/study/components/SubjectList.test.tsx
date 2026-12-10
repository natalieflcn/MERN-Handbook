import { describe, expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import { renderRoutes } from "../../../test/renderWithProviders";
import type { Subject } from "../types";
import SubjectList from "./SubjectList";
import SubjectHeader from "./SubjectHeader";

// Small fixtures, so the singular forms ("1 set", "1 question") show; the
// real content has no subject with a single question.
const card = (n: number) => ({
  id: `q${n}`,
  question: `Q${n}?`,
  answer: `A${n}.`,
});
const tiny: Subject = {
  id: "tiny",
  name: "Tiny",
  description: "One set, one question.",
  sets: [{ id: "only", title: "Only", description: "", cards: [card(1)] }],
};
const big: Subject = {
  id: "big",
  name: "Big",
  description: "Two sets.",
  sets: [
    { id: "a", title: "A", description: "", cards: [card(1), card(2)] },
    { id: "b", title: "B", description: "", cards: [card(3)] },
  ],
};

describe("SubjectList", () => {
  it("counts the subjects and gives each card its size, in the singular for one", async () => {
    await renderRoutes([
      {
        path: "/",
        element: <SubjectList basePath="/test" subjects={[tiny, big]} />,
      },
    ]);

    const list = screen.getByRole("region", { name: "Subjects" });
    expect(within(list).getByText("2 subjects")).toBeInTheDocument();
    const tinyCard = within(list)
      .getByRole("link", { name: "Tiny" })
      .closest("li")!;
    expect(
      within(tinyCard).getByText("1 set · 1 question"),
    ).toBeInTheDocument();
    const bigCard = within(list)
      .getByRole("link", { name: "Big" })
      .closest("li")!;
    expect(
      within(bigCard).getByText("2 sets · 3 questions"),
    ).toBeInTheDocument();
  });

  it("says '1 subject' when there is only one", async () => {
    await renderRoutes([
      {
        path: "/",
        element: <SubjectList basePath="/study" subjects={[tiny]} />,
      },
    ]);
    expect(screen.getByText("1 subject")).toBeInTheDocument();
  });

  it("links a card's name and its Browse button to the subject in the given section", async () => {
    await renderRoutes([
      {
        path: "/",
        element: <SubjectList basePath="/test" subjects={[tiny]} />,
      },
    ]);
    expect(
      screen.getByRole("heading", { level: 3, name: "Tiny" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Tiny" })).toHaveAttribute(
      "href",
      "/test/tiny",
    );
    const browse = screen.getByRole("link", { name: "Browse Tiny sets" });
    expect(browse).toHaveAttribute("href", "/test/tiny");
    // Reads "Browse" on screen; the aria-label names the subject.
    expect(browse).toHaveTextContent(/^Browse$/);
  });
});

describe("SubjectHeader", () => {
  it("names the subject in the h1, links back to every subject and gives its size", async () => {
    await renderRoutes([
      {
        path: "/",
        element: <SubjectHeader basePath="/study" subject={tiny} />,
      },
    ]);
    expect(
      screen.getByRole("heading", { level: 1, name: "Tiny" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "All Subjects" })).toHaveAttribute(
      "href",
      "/study",
    );
    expect(screen.getByText("One set, one question.")).toBeInTheDocument();
    expect(screen.getByText("1 set · 1 question")).toBeInTheDocument();
  });
});
