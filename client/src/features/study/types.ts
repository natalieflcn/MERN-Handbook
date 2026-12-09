// Content shapes for Study Mode. These mirror the planned tables
// (Subject → FlashcardSet → Flashcard), so the mock data can later be swapped
// for API responses. Guests only ever receive published content, so the mock
// data leaves out the draft/published status.

export interface Flashcard {
  id: string;
  question: string;
  answer: string;
}

export interface FlashcardSet {
  id: string;
  title: string;
  description: string;
  cards: Flashcard[]; // at most 30 per set (MAX_CARDS_PER_SET)
}

export interface Subject {
  id: string;
  name: string;
  description: string;
  sets: FlashcardSet[];
}
