import type { Box, Grade } from "./leitner";

// Where each card starts in a student's study session: the box matching its
// grade from the most recent test that included it. A 4 is capped to Box 3,
// so even a mastered card is reviewed once. Cards with no test grade aren't
// listed, so they start in Box 1 (see createSession). Guests don't use this.
//
// `tests` are the set's tests, newest first. Only the shape this needs is
// required, so Study doesn't depend on Test Mode's record type.
export function startingBoxes(
  tests: readonly { responses: readonly { cardId: string; grade: Grade }[] }[],
): Partial<Record<string, Box>> {
  const boxes: Partial<Record<string, Box>> = {};
  for (const test of tests) {
    for (const { cardId, grade } of test.responses) {
      // Newest first, so the first grade seen for a card is its latest.
      if (boxes[cardId] === undefined)
        boxes[cardId] = Math.min(grade, 3) as Box;
    }
  }
  return boxes;
}
