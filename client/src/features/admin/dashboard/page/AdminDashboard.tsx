import { useLoaderData } from "react-router";
import ButtonLink from "../../../../components/ui/ButtonLink";
import { useAuth } from "../../../auth/useAuth";
import ActivityCalendar from "../../../dashboard/components/ActivityCalendar";
import type { AdminDashboardData } from "../loader";
import { cardsCreatedBy } from "../rankings";
import AdminSummaryTiles from "../components/AdminSummaryTiles";
import {
  CardsByAdmin,
  MostActiveStudents,
  MostMissedQuestions,
  NewestStudents,
  PopularSets,
  StrugglingSets,
} from "../components/AdminDashboardTables";

// How many sessions one shade of green stands for in the platform
// calendars (a student's calendar uses 1).
const SESSIONS_PER_LEVEL = 2;

// What the calendars' totals count: "483 study sessions", "483 tests
// taken".
const studyNoun = (n: number) => (n === 1 ? "study session" : "study sessions");
const testNoun = (n: number) => (n === 1 ? "test taken" : "tests taken");

// /admin/dashboard — how the platform is used, laid out like the student
// dashboard: the summary row, platform-wide study and test calendars, then
// the tables (students, then sets, then cards, then admins). Every number
// comes from the loader (see adminDashboardLoader); the activity is dummy
// data for now.
function AdminDashboard() {
  const {
    overview,
    study,
    tests,
    newestStudents,
    mostActive,
    popularSets,
    strugglingSets,
    mostMissed,
    cardsByAdmin,
  } = useLoaderData<AdminDashboardData>();
  const { user } = useAuth();

  return (
    <div className="page-container flex flex-col gap-10 py-10">
      <h1 className="font-display text-[40px] leading-[1.1] font-semibold tracking-[-0.02em] text-light-0">
        Dashboard
      </h1>

      <AdminSummaryTiles
        overview={overview}
        yourCards={user ? cardsCreatedBy(cardsByAdmin, user.id) : 0}
      />

      <div className="grid gap-8 lg:grid-cols-2">
        <ActivityCalendar
          title="Study Session Activity"
          unit="study session"
          activity={study}
          perLevel={SESSIONS_PER_LEVEL}
          totalNoun={studyNoun}
        />
        <ActivityCalendar
          title="Test Taking Activity"
          unit="test"
          activity={tests}
          perLevel={SESSIONS_PER_LEVEL}
          totalNoun={testNoun}
        />
      </div>

      <NewestStudents students={newestStudents} />
      <MostActiveStudents students={mostActive} />
      <PopularSets sets={popularSets} />
      <StrugglingSets sets={strugglingSets} />
      <MostMissedQuestions cards={mostMissed} />
      <CardsByAdmin admins={cardsByAdmin} />

      <div className="flex justify-end">
        <ButtonLink to="/admin/account">Account settings</ButtonLink>
      </div>
    </div>
  );
}

export default AdminDashboard;
