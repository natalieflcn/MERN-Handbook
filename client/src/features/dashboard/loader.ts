import {
  getActivityWeeks,
  getStreaks,
  type ActivityDay,
  type Streaks,
} from "./activity";
import * as dashboardService from "./services/dashboardService";
import type { Dashboard } from "./types";

// One activity calendar: its grid and its streaks.
export interface Activity {
  weeks: ActivityDay[][];
  streaks: Streaks;
}

// The calendars are worked out here rather than on the server, because
// only the browser knows the student's time zone.
export interface DashboardData extends Omit<
  Dashboard,
  "studyTimes" | "testTimes"
> {
  study: Activity;
  tests: Activity;
}

// Also used by the admin Dashboard.
export function toActivity(timestamps: number[], now: number): Activity {
  return {
    weeks: getActivityWeeks(timestamps, now),
    streaks: getStreaks(timestamps, now),
  };
}

// /dashboard — everything the page shows. A loader re-runs on every visit,
// so a test or study session finished since the last visit is counted.
export async function dashboardLoader(): Promise<DashboardData> {
  const { studyTimes, testTimes, ...scores } =
    await dashboardService.getDashboard();
  const now = Date.now();
  return {
    ...scores,
    study: toActivity(studyTimes, now),
    tests: toActivity(testTimes, now),
  };
}
