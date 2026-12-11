import type { LoaderFunctionArgs } from "react-router";
import {
  contentLoaders,
  type SetData,
  type SetSessionData,
} from "../study/page/loaders";
import { parseTimerSeconds } from "./testSession";
import { getTestHistory } from "./data/testHistory";
import {
  getAttemptPage,
  getTrackRecord,
  type AttemptPage,
  type TrackRecord,
} from "./trackRecord";

// The Test pages pick content by URL exactly like the Study pages, with
// 404 links that stay under /test.
const { subjectLoader, setLoader, sessionLoader } = contentLoaders("/test");
export { subjectLoader };

export interface TestSetupData extends SetData {
  trackRecord: TrackRecord | null;
  // The first page of the test history table, newest first. Later pages
  // are fetched by the table itself (see fetchAttemptPage).
  history: AttemptPage;
}

// /test/:subjectSlug/:setSlug — the set, plus the student's history with it:
// the track record and the first page of attempts. A loader re-runs on
// every navigation here, so coming back from a finished test shows the new
// attempt.
// (The history is still mock data, kept by slug until it uses the API.)
export async function testSetupLoader(
  args: LoaderFunctionArgs,
): Promise<TestSetupData> {
  const data = await setLoader(args);
  const tests = getTestHistory();
  return {
    ...data,
    trackRecord: getTrackRecord(tests, data.set.slug),
    history: getAttemptPage(tests, data.set.slug, 1),
  };
}

export interface TestSessionData extends SetSessionData {
  timerSeconds: number;
}

// /test/:subjectSlug/:setSlug/session?timer=N — the set, plus the seconds per
// question from the URL (30 if it's missing or invalid).
export async function testSessionLoader(
  args: LoaderFunctionArgs,
): Promise<TestSessionData> {
  const timer = new URL(args.request.url).searchParams.get("timer");
  return {
    ...(await sessionLoader(args)),
    timerSeconds: parseTimerSeconds(timer),
  };
}
