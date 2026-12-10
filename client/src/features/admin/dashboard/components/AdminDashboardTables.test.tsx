import { describe, expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { renderRoutes } from "../../../../test/renderWithProviders";
import * as Tables from "./AdminDashboardTables";
import {
  CardsByAdmin,
  MostActiveStudents,
  MostMissedQuestions,
  NewestStudents,
  PopularSets,
  StrugglingSets,
} from "./AdminDashboardTables";
import type { ScoredSet } from "../rankings";
import type {
  AdminCards,
  CardMisses,
  SetActivity,
  StudentActivity,
} from "../types";

// Dec 5, 2026, 11:19 AM local time.
const DEC_5 = new Date(2026, 11, 5, 11, 19).getTime();

function student(overrides: Partial<StudentActivity> = {}): StudentActivity {
  return {
    id: "user-1",
    name: "Maya Chen",
    email: "maya.chen@example.com",
    joinedAt: DEC_5,
    testsTaken: 6,
    studySessions: 9,
    lastActiveAt: DEC_5,
    ...overrides,
  };
}

function set(overrides: Partial<SetActivity> = {}): SetActivity {
  return {
    setId: "js-closures",
    title: "Closures",
    setSlug: "js-closures",
    subjectName: "JavaScript",
    subjectSlug: "javascript",
    testsTaken: 58,
    studySessions: 92,
    studentsTested: 19,
    averageScore: 52,
    ...overrides,
  };
}

const scoredSet = (overrides: Partial<ScoredSet> = {}): ScoredSet => ({
  ...set(),
  averageScore: 52,
  ...overrides,
});

function card(overrides: Partial<CardMisses> = {}): CardMisses {
  return {
    cardId: "card-1",
    question:
      "What is the difference between the microtask and macrotask queues?",
    setTitle: "Event Loop",
    setSlug: "node-event-loop",
    subjectName: "Node.js",
    subjectSlug: "nodejs",
    answers: 46,
    misses: 29,
    ...overrides,
  };
}

function admin(overrides: Partial<AdminCards> = {}): AdminCards {
  return {
    id: "user-26",
    name: "Nina Ortiz",
    email: "nina.ortiz@example.com",
    joinedAt: DEC_5,
    cardsCreated: 64,
    ...overrides,
  };
}

// The tables hold links, so they render inside a router.
const setup = (ui: ReactNode) => renderRoutes([{ path: "/", element: ui }]);

const panel = (name: string) => screen.getByRole("region", { name });
const headers = () =>
  screen.getAllByRole("columnheader").map((h) => h.textContent);
const dataRows = () => screen.getAllByRole("row").slice(1);
const rowNames = () =>
  dataRows().map((r) => within(r).getByRole("rowheader").textContent);
const cells = (row: HTMLElement) =>
  within(row)
    .getAllByRole("cell")
    .map((c) => c.textContent);
const href = (link: HTMLElement) => link.getAttribute("href");

describe("removed tables", () => {
  it("has no Most Improved table", () => {
    expect(Tables).not.toHaveProperty("MostImproved");
  });
});

describe("NewestStudents", () => {
  it("is a panel named by its heading, with a count and explanation", async () => {
    await setup(<NewestStudents students={[student()]} />);
    expect(panel("Newest Students")).toBeInTheDocument();
    expect(screen.getByText("1 student")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "About Newest Students" }),
    ).toBeInTheDocument();
  });

  it("shows each student's email and join date, with an unlabeled Actions column", async () => {
    await setup(
      <NewestStudents
        students={[
          student({ joinedAt: new Date(2026, 11, 9, 8).getTime() }),
          student({
            id: "user-2",
            name: "Jordan Patel",
            email: "jordan.patel@example.com",
          }),
        ]}
      />,
    );
    expect(headers()).toEqual(["STUDENT", "EMAIL", "JOINED", "Actions"]);
    expect(screen.getByText("Actions")).toHaveClass("sr-only");
    expect(screen.getByText("2 students")).toBeInTheDocument();
    expect(rowNames()).toEqual(["Maya Chen", "Jordan Patel"]);
    expect(cells(dataRows()[0])).toEqual([
      "maya.chen@example.com",
      "December 9, 2026",
      "View profile of Maya Chen",
    ]);
  });

  it("no longer shows tests or study sessions", async () => {
    await setup(<NewestStudents students={[student()]} />);
    expect(headers()).not.toContain("TESTS");
    expect(headers()).not.toContain("STUDY SESSIONS");
  });

  it("names each row by the student, linking to their profile", async () => {
    await setup(<NewestStudents students={[student()]} />);
    const head = screen.getByRole("rowheader", { name: "Maya Chen" });
    expect(head).toHaveAttribute("scope", "row");
    expect(href(within(head).getByRole("link", { name: "Maya Chen" }))).toBe(
      "/admin/users/user-1",
    );
  });

  it("ends each row with a View Profile link to the student's profile", async () => {
    await setup(
      <NewestStudents
        students={[student(), student({ id: "user-2", name: "Jordan Patel" })]}
      />,
    );
    const maya = screen.getByRole("link", {
      name: "View profile of Maya Chen",
    });
    expect(href(maya)).toBe("/admin/users/user-1");
    expect(
      href(screen.getByRole("link", { name: "View profile of Jordan Patel" })),
    ).toBe("/admin/users/user-2");
    // The last cell, right-aligned, showing only "View profile".
    const lastCell = within(dataRows()[0]).getAllByRole("cell").pop()!;
    expect(lastCell).toContainElement(maya);
    expect(lastCell).toHaveClass("text-right");
    expect(within(maya).getByText("of Maya Chen")).toHaveClass("sr-only");
  });

  it("shows its empty message and no table without students", async () => {
    await setup(<NewestStudents students={[]} />);
    expect(screen.getByText("0 students")).toBeInTheDocument();
    expect(
      screen.getByText("Students who sign up will be listed here."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });
});

describe("MostActiveStudents", () => {
  it("shows tests, study sessions, join date, last active and an Actions column", async () => {
    await setup(<MostActiveStudents students={[student()]} />);
    expect(panel("Most Active Students")).toBeInTheDocument();
    expect(headers()).toEqual([
      "STUDENT",
      "TESTS",
      "STUDY SESSIONS",
      "JOINED",
      "LAST ACTIVE",
      "Actions",
    ]);
    const [row] = dataRows();
    expect(within(row).getByRole("rowheader")).toHaveTextContent("Maya Chen");
    expect(cells(row).slice(0, 3)).toEqual(["6", "9", "December 5, 2026"]);
    const lastActive = within(row).getAllByRole("cell")[3];
    expect(within(lastActive).getByText("Dec 5, 2026")).toBeInTheDocument();
    expect(within(lastActive).getByText("11:19 AM")).toBeInTheDocument();
  });

  it("no longer shows a Total column", async () => {
    await setup(<MostActiveStudents students={[student()]} />);
    expect(headers()).not.toContain("TOTAL");
    expect(cells(dataRows()[0])).not.toContain("15");
  });

  it("links the student's name and View Profile to their profile", async () => {
    await setup(<MostActiveStudents students={[student()]} />);
    expect(
      href(
        within(screen.getByRole("rowheader")).getByRole("link", {
          name: "Maya Chen",
        }),
      ),
    ).toBe("/admin/users/user-1");
    expect(
      href(screen.getByRole("link", { name: "View profile of Maya Chen" })),
    ).toBe("/admin/users/user-1");
  });

  it("says Never for a student who has never been active", async () => {
    await setup(
      <MostActiveStudents students={[student({ lastActiveAt: null })]} />,
    );
    expect(within(dataRows()[0]).getByText("Never")).toBeInTheDocument();
  });

  it("shows its empty message without students", async () => {
    await setup(<MostActiveStudents students={[]} />);
    expect(
      screen.getByText("Students who take tests or study will be listed here."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });
});

describe("PopularSets", () => {
  it("shows each set's subject, tests, study sessions and average score", async () => {
    await setup(
      <PopularSets
        sets={[
          set(),
          set({
            setId: "react-hooks",
            title: "Hooks",
            setSlug: "react-hooks",
            subjectName: "React.js",
            subjectSlug: "react",
          }),
        ]}
      />,
    );
    expect(panel("Popular Sets")).toBeInTheDocument();
    expect(screen.getByText("2 sets")).toBeInTheDocument();
    expect(headers()).toEqual([
      "SET",
      "SUBJECT",
      "TESTS",
      "STUDY SESSIONS",
      "AVERAGE SCORE",
    ]);
    expect(rowNames()).toEqual(["Closures", "Hooks"]);
    expect(cells(dataRows()[0])).toEqual(["JavaScript", "58", "92", "52%"]);
  });

  it("no longer shows a Total column", async () => {
    await setup(<PopularSets sets={[set()]} />);
    expect(headers()).not.toContain("TOTAL");
    expect(cells(dataRows()[0])).not.toContain("150");
  });

  it("links the set to its admin page and the subject to its own", async () => {
    await setup(<PopularSets sets={[set()]} />);
    const head = screen.getByRole("rowheader", { name: "Closures" });
    expect(href(within(head).getByRole("link", { name: "Closures" }))).toBe(
      "/admin/content/javascript/js-closures",
    );
    expect(href(screen.getByRole("link", { name: "JavaScript" }))).toBe(
      "/admin/content/javascript",
    );
  });

  it("colors the average score by its band, in large bold text", async () => {
    await setup(
      <PopularSets
        sets={[
          set({ setId: "a", title: "Low", averageScore: 47 }),
          set({ setId: "b", title: "High", averageScore: 92 }),
        ]}
      />,
    );
    const low = within(dataRows()[0]).getByText("47%");
    expect(low.tagName).toBe("TD");
    expect(low).toHaveClass("text-red-0", "text-[19px]", "font-bold");
    expect(within(dataRows()[1]).getByText("92%")).toHaveClass(
      "text-green-100",
    );
  });

  it.each([
    [39, "text-red-100"],
    [40, "text-red-0"],
    [59, "text-red-0"],
    [60, "text-orange-100"],
    [80, "text-green-0"],
    [100, "text-green-100"],
  ])("colors an average of %i with %s", async (score, tone) => {
    await setup(<PopularSets sets={[set({ averageScore: score })]} />);
    expect(screen.getByText(`${score}%`)).toHaveClass(tone);
  });

  it("shows an average of 0 as 0%, not as untested", async () => {
    await setup(<PopularSets sets={[set({ averageScore: 0 })]} />);
    expect(screen.getByText("0%")).toHaveClass("text-red-100");
    expect(screen.queryByText("Not tested yet")).not.toBeInTheDocument();
  });

  it("shows a dash for a set no one has tested, read out as Not tested yet", async () => {
    await setup(
      <PopularSets
        sets={[set({ testsTaken: 0, studentsTested: 0, averageScore: null })]}
      />,
    );
    const lastCell = within(dataRows()[0]).getAllByRole("cell").pop()!;
    expect(within(lastCell).getByText("—")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    expect(within(lastCell).getByText("Not tested yet")).toHaveClass("sr-only");
    expect(lastCell).not.toHaveTextContent("%");
  });

  it("has no View Profile link", async () => {
    await setup(<PopularSets sets={[set()]} />);
    expect(
      screen.queryByRole("link", { name: /View profile/i }),
    ).not.toBeInTheDocument();
  });

  it("shows its empty message without sets", async () => {
    await setup(<PopularSets sets={[]} />);
    expect(screen.getByText("0 sets")).toBeInTheDocument();
    expect(
      screen.getByText("Sets students test or study will be listed here."),
    ).toBeInTheDocument();
  });
});

describe("StrugglingSets", () => {
  it("shows each set's average score, students tested and tests", async () => {
    await setup(<StrugglingSets sets={[scoredSet()]} />);
    expect(panel("Struggling Sets")).toBeInTheDocument();
    expect(screen.getByText("1 set")).toBeInTheDocument();
    expect(headers()).toEqual([
      "SET",
      "SUBJECT",
      "AVERAGE SCORE",
      "STUDENTS TESTED",
      "TESTS",
    ]);
    expect(cells(dataRows()[0])).toEqual(["JavaScript", "52%", "19", "58"]);
  });

  it("shows the average as a colored percentage, not a donut", async () => {
    await setup(<StrugglingSets sets={[scoredSet({ averageScore: 41 })]} />);
    const score = screen.getByText("41%");
    expect(score.tagName).toBe("TD");
    expect(score).toHaveClass("text-red-0", "text-[19px]", "font-bold");
    // No donut ring in the row (the panel's ⓘ icon is an SVG too).
    expect(dataRows()[0].querySelector("svg")).toBeNull();
  });

  it("links the set and subject to their admin pages", async () => {
    await setup(<StrugglingSets sets={[scoredSet()]} />);
    expect(href(screen.getByRole("link", { name: "Closures" }))).toBe(
      "/admin/content/javascript/js-closures",
    );
    expect(href(screen.getByRole("link", { name: "JavaScript" }))).toBe(
      "/admin/content/javascript",
    );
  });

  it("explains the 3-student minimum in its tooltip and empty message", async () => {
    await setup(<StrugglingSets sets={[]} />);
    expect(
      screen.getByText(
        "Sets tested by at least 3 students will be ranked here.",
      ),
    ).toBeInTheDocument();
    const info = screen.getByRole("button", { name: "About Struggling Sets" });
    expect(
      document.getElementById(info.getAttribute("aria-describedby")!),
    ).toHaveTextContent(/at least 3 students/);
  });
});

describe("MostMissedQuestions", () => {
  it("shows each question's set, subject, answers and miss rate with the misses under it", async () => {
    await setup(<MostMissedQuestions cards={[card()]} />);
    expect(panel("Most Missed Questions")).toBeInTheDocument();
    expect(screen.getByText("1 question")).toBeInTheDocument();
    expect(headers()).toEqual([
      "QUESTION",
      "SET",
      "SUBJECT",
      "ANSWERS",
      "MISS RATE",
    ]);
    const [row] = dataRows();
    expect(within(row).getByRole("rowheader")).toHaveTextContent(
      "What is the difference between the microtask and macrotask queues?",
    );
    expect(cells(row).slice(0, 3)).toEqual(["Event Loop", "Node.js", "46"]);
    expect(within(row).getByText("63%")).toBeInTheDocument();
    expect(within(row).getByText("29 of 46")).toBeInTheDocument();
  });

  it("links the set and subject, but leaves the question as plain text", async () => {
    await setup(<MostMissedQuestions cards={[card()]} />);
    expect(href(screen.getByRole("link", { name: "Event Loop" }))).toBe(
      "/admin/content/nodejs/node-event-loop",
    );
    expect(href(screen.getByRole("link", { name: "Node.js" }))).toBe(
      "/admin/content/nodejs",
    );
    expect(
      within(screen.getByRole("rowheader")).queryByRole("link"),
    ).not.toBeInTheDocument();
    expect(screen.getAllByRole("link")).toHaveLength(2);
  });

  it("shows its empty message without cards", async () => {
    await setup(<MostMissedQuestions cards={[]} />);
    expect(screen.getByText("0 questions")).toBeInTheDocument();
    expect(
      screen.getByText("Cards answered in tests will be ranked here."),
    ).toBeInTheDocument();
  });
});

describe("CardsByAdmin", () => {
  it("shows each admin's email, cards created and join date", async () => {
    await setup(
      <CardsByAdmin
        admins={[
          admin(),
          admin({
            id: "user-31",
            name: "Daniel Park",
            email: "daniel.park@example.com",
            joinedAt: new Date(2026, 11, 3, 9).getTime(),
            cardsCreated: 0,
          }),
        ]}
      />,
    );
    expect(panel("Cards Created by Admins")).toBeInTheDocument();
    expect(screen.getByText("2 admins")).toBeInTheDocument();
    const info = screen.getByRole("button", {
      name: "About Cards Created by Admins",
    });
    expect(
      document.getElementById(info.getAttribute("aria-describedby")!),
    ).toHaveTextContent("How many cards each admin has created.");
    expect(headers()).toEqual(["ADMIN", "EMAIL", "CARDS CREATED", "JOINED"]);
    const [nina, daniel] = dataRows();
    expect(within(nina).getByRole("rowheader")).toHaveTextContent("Nina Ortiz");
    expect(cells(nina)).toEqual([
      "nina.ortiz@example.com",
      "64",
      "December 5, 2026",
    ]);
    expect(cells(daniel)).toEqual([
      "daniel.park@example.com",
      "0",
      "December 3, 2026",
    ]);
  });

  it("no longer shows when the last card was added", async () => {
    await setup(<CardsByAdmin admins={[admin()]} />);
    expect(headers()).not.toContain("LAST CARD ADDED");
    expect(screen.queryByText("Never")).not.toBeInTheDocument();
  });

  it("links each admin's name to their profile, with no View Profile link", async () => {
    await setup(<CardsByAdmin admins={[admin()]} />);
    const head = screen.getByRole("rowheader", { name: "Nina Ortiz" });
    expect(head).toHaveAttribute("scope", "row");
    expect(href(within(head).getByRole("link", { name: "Nina Ortiz" }))).toBe(
      "/admin/users/user-26",
    );
    expect(
      screen.queryByRole("link", { name: /View profile/i }),
    ).not.toBeInTheDocument();
  });

  it("uses the singular for one admin", async () => {
    await setup(<CardsByAdmin admins={[admin()]} />);
    expect(screen.getByText("1 admin")).toBeInTheDocument();
  });

  it("shows its empty message without admins", async () => {
    await setup(<CardsByAdmin admins={[]} />);
    expect(screen.getByText("No admins yet.")).toBeInTheDocument();
  });
});
