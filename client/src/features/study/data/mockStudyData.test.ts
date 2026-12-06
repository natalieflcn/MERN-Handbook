import { describe, expect, it } from "vitest";
import { SUBJECTS, countCards, findSet } from "./mockStudyData";

// Guards the content file, since it's edited by hand: ids must be unique (the
// pages and sessions look things up by id) and sets must respect the rules.
describe("mock study data", () => {
  const sets = SUBJECTS.flatMap((s) => s.sets);
  const cards = sets.flatMap((s) => s.cards);

  it("has unique subject, set and card ids", () => {
    const unique = (list: string[]) => new Set(list).size === list.length;
    expect(unique(SUBJECTS.map((s) => s.id))).toBe(true);
    expect(unique(sets.map((s) => s.id))).toBe(true);
    expect(unique(cards.map((c) => c.id))).toBe(true);
  });

  it.each(sets.map((s) => [s.id, s] as const))(
    "set %s has 1–25 cards",
    (_, set) => {
      expect(set.cards.length).toBeGreaterThanOrEqual(1);
      expect(set.cards.length).toBeLessThanOrEqual(25);
    },
  );

  it("has no blank questions or answers", () => {
    for (const card of cards) {
      expect(card.question.trim()).not.toBe("");
      expect(card.answer.trim()).not.toBe("");
    }
  });

  it("finds a set with its subject, and returns null for unknown ids", () => {
    const found = findSet("react-hooks");
    expect(found?.subject.id).toBe("react");
    expect(found?.set.title).toBe("Hooks");
    expect(findSet("does-not-exist")).toBeNull();
  });

  it("counts every card in a subject", () => {
    const js = SUBJECTS.find((s) => s.id === "javascript")!;
    expect(countCards(js)).toBe(
      js.sets.reduce((sum, s) => sum + s.cards.length, 0),
    );
  });
});
