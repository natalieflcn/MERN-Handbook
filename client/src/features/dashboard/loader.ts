import { SUBJECTS } from "../study/data/mockStudyData";
import { getStudyHistory } from "../study/data/studyHistory";
import { getTestHistory } from "../test/data/testHistory";
import {
  getMasteredSets,
  getNeedsReview,
  getOverview,
  getSubjectScores,
  getTestedSets,
  type Overview,
  type SubjectScore,
  type TestedSet,
} from "./scores";
import {
  getActivityWeeks,
  getStreaks,
  type ActivityDay,
  type Streaks,
} from "./activity";

// One activity calendar: its grid and its streaks.
export interface Activity {
  weeks: ActivityDay[][];
  streaks: Streaks;
}

// In the page's order, top to bottom.
export interface DashboardData {
  overview: Overview;
  study: Activity;
  tests: Activity;
  subjects: SubjectScore[];
  needsReview: TestedSet[];
  masteredSets: TestedSet[];
  testedSets: TestedSet[];
}

function activity(timestamps: number[], now: number): Activity {
  return {
    weeks: getActivityWeeks(timestamps, now),
    streaks: getStreaks(timestamps, now),
  };
}

// /dashboard — everything the page shows, worked out from the student's
// test and study history. A loader re-runs on every visit, so a test or
// study session finished since the last visit is counted. With the backend
// this becomes one request, like GET /api/dashboard.
export function dashboardLoader(): DashboardData {
  const tests = getTestHistory();
  const studySessions = getStudyHistory();
  const now = Date.now();

  const subjects = getSubjectScores(SUBJECTS, tests, studySessions);
  return {
    overview: getOverview(subjects, tests),
    study: activity(
      studySessions.map((s) => s.endedAt),
      now,
    ),
    tests: activity(
      tests.map((t) => t.endedAt),
      now,
    ),
    subjects,
    needsReview: getNeedsReview(subjects),
    masteredSets: getMasteredSets(subjects),
    testedSets: getTestedSets(subjects),
  };
}
