import type { StudyFlashcard } from "../types";
import type { Box } from "./leitner";

// Where each card starts in a study session: the box matching its grade in
// the student's latest test. A 4 is capped to Box 3, so even a mastered
// card is reviewed once. Cards with no grade (all of a guest's) aren't
// listed, so they start in Box 1 (see createSession).
export function startingBoxes(
  cards: readonly Pick<StudyFlashcard, "id" | "lastGrade">[],
): Partial<Record<string, Box>> {
  const boxes: Partial<Record<string, Box>> = {};
  for (const { id, lastGrade } of cards) {
    if (lastGrade !== null) boxes[id] = Math.min(lastGrade, 3) as Box;
  }
  return boxes;
}
