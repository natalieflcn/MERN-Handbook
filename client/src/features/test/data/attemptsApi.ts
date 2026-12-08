import { getAttemptPage, type AttemptPage } from "../trackRecord";
import { getTestHistory } from "./testHistory";

// Stands in for the API call the test history table will make, something
// like GET /api/sets/:setId/attempts?page=N. It's async and waits a moment,
// like a network request, so the table already handles the wait.
export async function fetchAttemptPage(
  setId: string,
  page: number,
): Promise<AttemptPage> {
  await new Promise((resolve) => setTimeout(resolve, 150));
  return getAttemptPage(getTestHistory(), setId, page);
}
