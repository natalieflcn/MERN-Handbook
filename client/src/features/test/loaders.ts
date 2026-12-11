import type { LoaderFunctionArgs } from "react-router";
import {
  contentLoaders,
  or404,
  type SetData,
  type SetSessionData,
} from "../study/page/loaders";
import * as testService from "./services/testService";
import { parseTimerSeconds } from "./testSession";
import type { AttemptPage, TrackRecord } from "./types";

// The Test pages pick content by URL exactly like the Study pages, with
// 404 links that stay under /test.
const { subjectLoader, setLoader, sessionLoader, noSet } =
  contentLoaders("/test");
export { subjectLoader };

export interface TestSetupData extends SetData {
  trackRecord: TrackRecord | null;
  // The first page of the test history table, newest first. The table
  // fetches later pages itself.
  history: AttemptPage;
}

// /test/:subjectSlug/:setSlug — the set, plus the student's history with it:
// the track record and the first page of attempts. A loader re-runs on
// every navigation here, so coming back from a finished test shows the new
// attempt.
export async function testSetupLoader(
  args: LoaderFunctionArgs,
): Promise<TestSetupData> {
  const slugs = [args.params.subjectSlug!, args.params.setSlug!] as const;
  const [data, trackRecord, history] = await or404(
    Promise.all([
      setLoader(args),
      testService.getTrackRecord(...slugs),
      testService.getAttempts(...slugs, 1),
    ]),
    noSet,
  );
  return { ...data, trackRecord, history };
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
