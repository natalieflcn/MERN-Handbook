import * as authApi from "../../auth/mockUsersApi";
import * as contentApi from "../../content/contentApi";
import type { Page } from "../../content/types";
import { getActivityWeeks, getStreaks } from "../../dashboard/activity";
import type { Activity } from "../../dashboard/loader";
import { getMockAdminData, type PlatformRecords } from "./mockAdminData";
import {
  getCardsByAdmin,
  getMostActiveStudents,
  getMostMissedCards,
  getNewestStudents,
  getPlatformOverview,
  getPopularSets,
  getStrugglingSets,
  type PlatformOverview,
  type ScoredSet,
} from "./rankings";
import type {
  AdminCards,
  CardMisses,
  SetActivity,
  StudentActivity,
} from "./types";

// In the page's order, top to bottom.
export interface AdminDashboardData {
  overview: PlatformOverview;
  study: Activity;
  tests: Activity;
  newestStudents: StudentActivity[];
  mostActive: StudentActivity[];
  popularSets: SetActivity[];
  strugglingSets: ScoredSet[];
  mostMissed: CardMisses[];
  cardsByAdmin: AdminCards[];
}

function activity(timestamps: number[], now: number): Activity {
  return {
    weeks: getActivityWeeks(timestamps, now),
    streaks: getStreaks(timestamps, now),
  };
}

// Every item of a paged list, page by page.
async function allPages<T>(
  fetchPage: (page: number) => Promise<Page<T>>,
): Promise<T[]> {
  const first = await fetchPage(1);
  const items = [...first.items];
  for (let page = 2; page <= first.pageCount; page++) {
    items.push(...(await fetchPage(page)).items);
  }
  return items;
}

// The real accounts and content: every student, admin and set.
async function loadRecords(): Promise<PlatformRecords> {
  const list = { query: "", direction: "desc" as const };
  const students = await allPages((page) =>
    authApi.listStudents({ ...list, sort: "joined", page }),
  );
  const admins = await allPages((page) =>
    authApi.listAdmins({ ...list, sort: "cards", page }),
  );

  const subjects = await allPages(contentApi.listSubjects);
  const sets: PlatformRecords["sets"] = [];
  for (const subject of subjects) {
    const subjectSets = await allPages((page) =>
      contentApi.listSets(subject.id, page),
    );
    for (const set of subjectSets) {
      sets.push({
        setId: set.id,
        name: set.name,
        setSlug: set.slug,
        subjectName: subject.name,
        subjectSlug: subject.slug,
      });
    }
  }

  return {
    students: students.map(({ id, name, email, joinedAt }) => ({
      id,
      name,
      email,
      joinedAt,
    })),
    admins: admins.map(({ id, name, email, joinedAt, cardsCreated }) => ({
      id,
      name,
      email,
      joinedAt,
      cardsCreated,
    })),
    sets,
  };
}

// /admin/dashboard — every number the page shows. The students, admins
// and sets are the mock APIs' own; their activity is made up for now
// (getMockAdminData). With the backend this becomes one request, like
// GET /api/admin/dashboard, and the rankings move into SQL.
export async function adminDashboardLoader(): Promise<AdminDashboardData> {
  const now = Date.now();
  const source = getMockAdminData(now, await loadRecords());
  return {
    overview: getPlatformOverview(source, now),
    study: activity(source.studyTimes, now),
    tests: activity(source.testTimes, now),
    newestStudents: getNewestStudents(source.students),
    mostActive: getMostActiveStudents(source.students),
    popularSets: getPopularSets(source.sets),
    strugglingSets: getStrugglingSets(source.sets),
    mostMissed: getMostMissedCards(source.cards),
    cardsByAdmin: getCardsByAdmin(source.admins),
  };
}
