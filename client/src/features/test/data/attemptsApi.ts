import { getAttemptPage, type AttemptPage } from "../trackRecord";
import { getTestHistory, type TestResponseRecord } from "./testHistory";

// Stand-ins for the API calls the test history table will make. Both are
// async and wait a moment, like a network request, so the table already
// handles the wait.
const delay = () => new Promise((resolve) => setTimeout(resolve, 150));

// Like GET /api/sets/:setId/attempts?page=N: one page of rows, without
// each attempt's questions.
export async function fetchAttemptPage(
  setId: string,
  page: number,
): Promise<AttemptPage> {
  await delay();
  return getAttemptPage(getTestHistory(), setId, page);
}

// Like GET /api/attempts/:attemptId/responses: one attempt's questions and
// grades, fetched when its results dialog first opens.
export async function fetchAttemptResponses(
  attemptId: string,
): Promise<readonly TestResponseRecord[]> {
  await delay();
  const test = getTestHistory().find((t) => t.id === attemptId);
  if (!test) throw new Error(`No attempt with id ${attemptId}`);
  return test.responses;
}
