import type { Grade } from "./leitner/leitner";

// Study content, as the API sends it (docs/devnotes/api-design.md).
//
// Subjects and sets have an `id`, which never changes, and a `slug`, which
// is what URLs use. A set's slug is only unique within its subject.

export interface Flashcard {
  id: string;
  question: string;
  answer: string;
}

// A card in a study session or test.
export interface StudyFlashcard extends Flashcard {
  // The student's grade on it in their latest test. Null for guests, and
  // for cards they haven't been tested on.
  lastGrade: Grade | null;
}

export interface FlashcardSet {
  id: string;
  slug: string;
  name: string;
  description: string;
  cardCount: number;
}

export interface Subject {
  id: string;
  slug: string;
  name: string;
  description: string;
  sets: FlashcardSet[];
}

// The subject a set is in: enough to show and link to it.
export type SubjectRef = Pick<Subject, "slug" | "name">;
