import type { Subject } from "./types";

// How many cards a subject's sets have in total.
export function countCards(subject: Subject): number {
  return subject.sets.reduce((sum, set) => sum + set.cardCount, 0);
}
