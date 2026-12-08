import { useLoaderData } from "react-router";
import { buttonClass } from "../../../components/ui/buttonStyles";
import type { DashboardData } from "../loader";
import SummaryTiles from "../components/SummaryTiles";
import ActivityCalendar from "../components/ActivityCalendar";
import {
  MasteredSets,
  NeedsReview,
  SubjectOverview,
  TestHistory,
} from "../components/DashboardTables";

// /dashboard — the student's report card: the summary tiles, the study and
// test calendars, then the tables (subjects, what needs review, mastered
// sets, every tested set). Every number comes from the loader (see
// dashboardLoader).
function Dashboard() {
  const {
    overview,
    study,
    tests,
    subjects,
    needsReview,
    masteredSets,
    testedSets,
  } = useLoaderData<DashboardData>();

  return (
    <div className="page-container flex flex-col gap-10 py-10">
      <h1 className="font-display text-[40px] leading-[1.1] font-semibold tracking-[-0.02em] text-light-0">
        Dashboard
      </h1>

      <SummaryTiles overview={overview} />

      <div className="grid gap-7 lg:grid-cols-2">
        <ActivityCalendar
          title="Study Streak"
          unit="study session"
          activity={study}
        />
        <ActivityCalendar title="Test Streak" unit="test" activity={tests} />
      </div>

      <SubjectOverview subjects={subjects} />
      <NeedsReview sets={needsReview} />
      <MasteredSets sets={masteredSets} />
      <TestHistory sets={testedSets} />

      {/* Not wired up yet: Account Settings has no page. */}
      <div className="flex justify-end">
        <button type="button" className={buttonClass("primary")}>
          Account Settings
        </button>
      </div>
    </div>
  );
}

export default Dashboard;
