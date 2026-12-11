import type { Grade } from "../../study/leitner/leitner";

// Mock finished tests, for the admin pages until they use the API.

export interface TestResponseRecord {
  cardId: string;
  // Copies of the card's text at the time of the test, so history still
  // reads correctly if the card is edited or deleted later.
  question: string;
  answer: string;
  grade: Grade;
  expired: boolean;
  // Time on the clock (see TestResponse in testSession.ts).
  clockMs: number;
}

export interface TestSessionRecord {
  id: string;
  subjectId: string;
  setId: string;
  timerSeconds: number;
  // Epoch milliseconds.
  startedAt: number;
  endedAt: number;
  responses: TestResponseRecord[];
}
