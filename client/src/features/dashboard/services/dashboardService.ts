import { request, type ApiResponse } from "../../../services/apiClient";
import type { Dashboard, Overview, SubjectScore, TestedSet } from "../types";

// The API sends dates as text.
type WithTextDates<T> = Omit<T, "lastTestedAt" | "lastStudiedAt"> & {
  lastTestedAt: string;
  lastStudiedAt: string | null;
};

interface ApiDashboard {
  overview: Overview;
  studyTimes: string[];
  testTimes: string[];
  subjects: WithTextDates<SubjectScore>[];
  needsReview: WithTextDates<TestedSet>[];
  masteredSets: WithTextDates<TestedSet>[];
  testedSets: WithTextDates<TestedSet>[];
}

// Everything on the logged-in student's Dashboard.
export async function getDashboard(): Promise<Dashboard> {
  const { data } = await request<ApiResponse<ApiDashboard>>("/me/dashboard");
  const dashboard = data.data;
  return {
    overview: dashboard.overview,
    studyTimes: dashboard.studyTimes.map(toMs),
    testTimes: dashboard.testTimes.map(toMs),
    subjects: dashboard.subjects.map(withMsDates),
    needsReview: dashboard.needsReview.map(withMsDates),
    masteredSets: dashboard.masteredSets.map(withMsDates),
    testedSets: dashboard.testedSets.map(withMsDates),
  };
}

const toMs = (date: string) => Date.parse(date);

// A subject or set with its dates in ms since the epoch.
function withMsDates<
  T extends { lastTestedAt: string; lastStudiedAt: string | null },
>(item: T) {
  return {
    ...item,
    lastTestedAt: toMs(item.lastTestedAt),
    lastStudiedAt:
      item.lastStudiedAt === null ? null : toMs(item.lastStudiedAt),
  };
}
