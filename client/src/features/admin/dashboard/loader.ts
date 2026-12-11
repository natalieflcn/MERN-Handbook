import { toActivity, type Activity } from "../../dashboard/loader";
import * as adminDashboardService from "./services/adminDashboardService";
import type { AdminDashboard } from "./types";

// The calendars are worked out here, as on the student Dashboard, because
// only the browser knows the admin's time zone.
export interface AdminDashboardData extends Omit<
  AdminDashboard,
  "studyTimes" | "testTimes"
> {
  study: Activity;
  tests: Activity;
}

// /admin/dashboard: everything the page shows.
export async function adminDashboardLoader(): Promise<AdminDashboardData> {
  const { studyTimes, testTimes, ...rest } =
    await adminDashboardService.getAdminDashboard();
  const now = Date.now();
  return {
    ...rest,
    study: toActivity(studyTimes, now),
    tests: toActivity(testTimes, now),
  };
}
