import type { LoaderFunctionArgs } from "react-router";
import { notFound } from "../../../router/notFound";
import * as authApi from "../../auth/mockUsersApi";
import type {
  AdminSummary,
  StudentSummary,
  StudentTest,
} from "../../auth/mockUsersApi";
import type { StudentStats } from "../../auth/mockStudentActivity";
import type { Page } from "../../content/types";
import { parseUsersQuery, type UsersQuery } from "./listParams";
import { usersPaths } from "./paths";

// Loaders for /admin/users. Like the content loaders, the list comes with
// page 1 only (the page fetches others itself), and a profile URL naming
// no account throws a 404, so the pages only ever see valid data.

// The list the URL asks for: students or admins, searched and sorted.
// React Router runs this again whenever the URL's search changes.
export type UsersData =
  | {
      options: Extract<UsersQuery, { role: "students" }>;
      students: Page<StudentSummary>;
    }
  | {
      options: Extract<UsersQuery, { role: "admins" }>;
      admins: Page<AdminSummary>;
    };

// An admin's profile needs only their summary; a student's also needs
// their stats and the first page of their tests (the table fetches later
// pages itself).
export type UserData =
  | { user: AdminSummary }
  | { user: StudentSummary; stats: StudentStats; tests: Page<StudentTest> };

// /admin/users?role=&q=&sort=&dir=
export async function usersLoader({
  request,
}: LoaderFunctionArgs): Promise<UsersData> {
  const options = parseUsersQuery(new URL(request.url).searchParams);
  if (options.role === "admins") {
    return {
      options,
      admins: await authApi.listAdmins({ ...options, page: 1 }),
    };
  }
  return {
    options,
    students: await authApi.listStudents({ ...options, page: 1 }),
  };
}

// /admin/users/:userId
export async function userLoader({
  params,
}: LoaderFunctionArgs): Promise<UserData> {
  const user = await authApi.getUser(params.userId ?? "");
  if (!user) {
    throw notFound({
      message: "This user doesn't exist.",
      back: { to: usersPaths.users, label: "Back to Users" },
    });
  }
  if (user.role === "admin") return { user };

  const [stats, tests] = await Promise.all([
    authApi.getStudentStatsFor(user.id),
    authApi.listStudentTests(user.id, 1),
  ]);
  return { user, stats, tests };
}
