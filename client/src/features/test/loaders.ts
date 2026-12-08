import type { LoaderFunctionArgs } from "react-router";
import { contentLoaders, type SetData } from "../study/page/loaders";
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
export const { subjectLoader, setLoader } = contentLoaders("/test");

export interface TestSetupData extends SetData {
  trackRecord: TrackRecord | null;
  // The first page of the test history table, newest first. Later pages
  // are fetched by the table itself (see fetchAttemptPage).
  history: AttemptPage;
}

// /test/:subjectId/:setId — the set, plus the student's history with it:
// the track record and the first page of attempts. A loader re-runs on
// every navigation here, so coming back from a finished test shows the new
// attempt.
export function testSetupLoader(args: LoaderFunctionArgs): TestSetupData {
  const data = setLoader(args);
  const tests = getTestHistory();
  return {
    ...data,
    trackRecord: getTrackRecord(tests, data.set.id),
    history: getAttemptPage(tests, data.set.id, 1),
  };
}

export interface TestSessionData extends SetData {
  timerSeconds: number;
}

// /test/:subjectId/:setId/session?timer=N — the set, plus the seconds per
// question from the URL (30 if it's missing or invalid).
export function testSessionLoader(args: LoaderFunctionArgs): TestSessionData {
  const timer = new URL(args.request.url).searchParams.get("timer");
  return { ...setLoader(args), timerSeconds: parseTimerSeconds(timer) };
}
