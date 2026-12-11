import { getOne } from "../../services/adminRequests";
import type { AdminCards, AdminDashboard, StudentActivity } from "../types";

// The API sends dates as text.
type ApiStudent = Omit<StudentActivity, "joinedAt" | "lastActiveAt"> & {
  joinedAt: string;
  lastActiveAt: string | null;
};
type ApiAdmin = Omit<AdminCards, "joinedAt"> & { joinedAt: string };

type ApiDashboard = Omit<
  AdminDashboard,
  "studyTimes" | "testTimes" | "newestStudents" | "mostActive" | "cardsByAdmin"
> & {
  studyTimes: string[];
  testTimes: string[];
  newestStudents: ApiStudent[];
  mostActive: ApiStudent[];
  cardsByAdmin: ApiAdmin[];
};

// Everything on the admin Dashboard.
export async function getAdminDashboard(): Promise<AdminDashboard> {
  const dashboard = await getOne<ApiDashboard>("/admin/dashboard");
  return {
    ...dashboard,
    studyTimes: dashboard.studyTimes.map(toMs),
    testTimes: dashboard.testTimes.map(toMs),
    newestStudents: dashboard.newestStudents.map(toStudent),
    mostActive: dashboard.mostActive.map(toStudent),
    cardsByAdmin: dashboard.cardsByAdmin.map((admin) => ({
      ...admin,
      joinedAt: toMs(admin.joinedAt),
    })),
  };
}

const toMs = (date: string) => Date.parse(date);

function toStudent(student: ApiStudent): StudentActivity {
  return {
    ...student,
    joinedAt: toMs(student.joinedAt),
    lastActiveAt:
      student.lastActiveAt === null ? null : toMs(student.lastActiveAt),
  };
}
