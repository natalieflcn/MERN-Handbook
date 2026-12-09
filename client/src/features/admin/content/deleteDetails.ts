import { plural } from "../../dashboard/plural";
import type { SetSummary, SubjectSummary } from "../../content/types";

// What deleting each kind of content takes with it, for the confirmation
// dialog. Used by the row buttons and the Delete buttons at the bottom of
// the subject and set pages, so both say the same thing.

export function subjectDeleteDetails(subject: SubjectSummary) {
  return `${subject.name} and its ${plural(subject.setCount, "set")} and ${plural(subject.cardCount, "card")} will be deleted.`;
}

export function setDeleteDetails(set: SetSummary) {
  return `${set.title} and its ${plural(set.cardCount, "card")} will be deleted.`;
}

export function cardDeleteDetails(question: string) {
  return `The card “${question}” and its answer will be deleted.`;
}
