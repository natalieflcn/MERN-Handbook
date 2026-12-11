import { request, type ApiResponse } from "../../../services/apiClient";
import type { TestResponse } from "../testSession";
import type {
  Attempt,
  AttemptPage,
  AttemptResponse,
  TrackRecord,
} from "../types";

// The logged-in student's finished tests on one set. Subjects and sets are
// named by their slugs.

// The API sends dates as text.
type ApiAttempt = Omit<Attempt, "endedAt"> & { endedAt: string };
type ApiTrackRecord = Omit<TrackRecord, "lastTakenAt"> & {
  lastTakenAt: string;
};

// One page of their tests, newest first.
export async function getAttempts(
  subjectSlug: string,
  setSlug: string,
  page: number,
): Promise<AttemptPage> {
  const { pagination, data } = await request<
    ApiResponse<ApiAttempt[]> & { pagination: Omit<AttemptPage, "attempts"> }
  >(`${testsPath(subjectSlug, setSlug)}?page=${page}`);
  return { ...pagination, attempts: data.data.map(toAttempt) };
}

// One test's questions and grades, in the order they were asked.
export async function getAttemptResponses(
  subjectSlug: string,
  setSlug: string,
  attemptId: string,
): Promise<AttemptResponse[]> {
  const { data } = await request<ApiResponse<{ responses: AttemptResponse[] }>>(
    `${testsPath(subjectSlug, setSlug)}/${attemptId}`,
  );
  return data.data.responses;
}

// Their overall record. Null before their first test.
export async function getTrackRecord(
  subjectSlug: string,
  setSlug: string,
): Promise<TrackRecord | null> {
  const { data } = await request<ApiResponse<ApiTrackRecord | null>>(
    `${setPath(subjectSlug, setSlug)}/track-record`,
  );
  const record = data.data;
  return record && { ...record, lastTakenAt: Date.parse(record.lastTakenAt) };
}

// A test that has just ended. Times are in ms since the epoch.
export interface FinishedTest {
  timerSeconds: number;
  startedAt: number;
  endedAt: number;
  // In the order they were asked.
  responses: TestResponse[];
}

// Saves a finished test. The server copies in the questions and answers.
export async function saveTest(
  subjectSlug: string,
  setSlug: string,
  test: FinishedTest,
): Promise<Attempt> {
  const { data } = await request<ApiResponse<ApiAttempt>>(
    testsPath(subjectSlug, setSlug),
    // Logging out would leave the results page, and lose the test.
    { method: "POST", body: test, stayOnLoggedOut: true },
  );
  return toAttempt(data.data);
}

function toAttempt(attempt: ApiAttempt): Attempt {
  return { ...attempt, endedAt: Date.parse(attempt.endedAt) };
}

function setPath(subjectSlug: string, setSlug: string) {
  return `/subjects/${encodeURIComponent(subjectSlug)}/sets/${encodeURIComponent(setSlug)}`;
}

function testsPath(subjectSlug: string, setSlug: string) {
  return `${setPath(subjectSlug, setSlug)}/test-sessions`;
}
