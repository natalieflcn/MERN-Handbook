import type { Grade } from "../study/leitner/leitner";

// A student's finished tests on one set, as the pages use them. The API
// sends dates as text; testService turns them into epoch milliseconds.

// Their overall record, for the Track Record panel. Scores are whole
// percents (see testScore), and times are time on the clock for a whole
// test.
export interface TrackRecord {
  attempts: number;
  lastTakenAt: number;
  latest: number;
  average: number;
  best: number;
  lowest: number;
  fastestMs: number;
  slowestMs: number;
}

// One finished test, as a row of the test history table. Its questions
// aren't included: the results dialog fetches them when it opens.
export interface Attempt {
  id: string;
  endedAt: number;
  score: number;
  // Points up or down from the test before it; null for the first.
  change: number | null;
  expiredCount: number;
  questionCount: number;
  clockMs: number;
}

// One page of them, newest first.
export interface AttemptPage {
  attempts: Attempt[];
  // Across all pages.
  total: number;
  page: number;
  pageCount: number;
  pageSize: number;
}

// One question of a finished test. The text is a copy from when the test
// was taken, in case the card has changed since.
export interface AttemptResponse {
  // Null if the card was deleted.
  cardId: string | null;
  question: string;
  answer: string;
  grade: Grade;
  expired: boolean;
  clockMs: number;
}
