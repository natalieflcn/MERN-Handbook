import { SUBJECTS } from "./mockStudyData";

// Finished study sessions, in memory until the backend exists (Phase 6+).
// This is activity only, for the dashboard's study calendar: no grades are
// kept, because Study Mode never feeds scores or assessment statistics.
// Sessions left before the last card aren't recorded.

export interface StudySessionRecord {
  id: string;
  subjectId: string;
  setId: string;
  // Epoch milliseconds.
  startedAt: number;
  endedAt: number;
  // How many cards the session covered (the whole set).
  cardCount: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

// A past session on a real mock set, so the calendar isn't empty.
function seed(
  subjectIndex: number,
  setIndex: number,
  daysAgo: number,
): StudySessionRecord {
  const subject = SUBJECTS[subjectIndex];
  const set = subject.sets[setIndex];
  const endedAt = Date.now() - daysAgo * DAY_MS;
  return {
    id: `seed-study-${set.id}-${daysAgo}`,
    subjectId: subject.id,
    setId: set.id,
    startedAt: endedAt - set.cards.length * 45_000,
    endedAt,
    cardCount: set.cards.length,
  };
}

// Newest first. A run of recent days (a current streak), a longer run a few
// weeks back (the longest streak), and some scattered days, including two
// sessions on one day so the calendar shows a darker square.
let history: StudySessionRecord[] = [
  seed(0, 0, 1),
  seed(0, 1, 2),
  seed(1, 0, 3),
  seed(0, 0, 4),
  seed(0, 0, 9),
  seed(3, 0, 16),
  seed(1, 1, 17),
  seed(0, 2, 18),
  seed(0, 0, 19),
  seed(0, 1, 20),
  seed(2, 0, 21),
  seed(0, 0, 21),
  seed(0, 0, 30),
  seed(1, 0, 44),
  seed(0, 0, 58),
];

export function getStudyHistory(): readonly StudySessionRecord[] {
  return history;
}

export function saveStudySession(
  record: Omit<StudySessionRecord, "id">,
): StudySessionRecord {
  const saved = { ...record, id: crypto.randomUUID() };
  history = [saved, ...history];
  return saved;
}
