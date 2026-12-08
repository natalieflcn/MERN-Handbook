import type { LoaderFunctionArgs } from "react-router";
import { contentLoaders, type SetData } from "../study/page/loaders";
import { parseTimerSeconds } from "./testSession";

// The Test pages pick content by URL exactly like the Study pages, with
// 404 links that stay under /test.
export const { subjectLoader, setLoader } = contentLoaders("/test");

export interface TestSessionData extends SetData {
  timerSeconds: number;
}

// /test/:subjectId/:setId/session?timer=N — the set, plus the seconds per
// question from the URL (30 if it's missing or invalid).
export function testSessionLoader(args: LoaderFunctionArgs): TestSessionData {
  const timer = new URL(args.request.url).searchParams.get("timer");
  return { ...setLoader(args), timerSeconds: parseTimerSeconds(timer) };
}
