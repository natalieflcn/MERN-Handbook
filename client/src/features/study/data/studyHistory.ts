// A mock study session, for the admin pages until they use the API.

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
