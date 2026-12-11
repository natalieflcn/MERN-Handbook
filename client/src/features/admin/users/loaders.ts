import type { LoaderFunctionArgs } from "react-router";
import type { NotFoundDetails } from "../../../router/notFound";
import type { Page } from "../../content/types";
import { or404 } from "../../study/page/loaders";
import { parseUsersQuery, type UsersQuery } from "./listParams";
import { usersPaths } from "./paths";
import * as userService from "./services/userService";
import type {
  AdminSummary,
  StudentProfileData,
  StudentSummary,
  StudentTest,
} from "./types";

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

// A student also needs the first page of their tests (the table fetches
// later pages itself).
export type UserData =
  | { user: AdminSummary }
  | { user: StudentProfileData; tests: Page<StudentTest> };

// /admin/users?role=&q=&sort=&dir=
export async function usersLoader({
  request,
}: LoaderFunctionArgs): Promise<UsersData> {
  const options = parseUsersQuery(new URL(request.url).searchParams);
  if (options.role === "admins") {
    return { options, admins: await userService.getAdmins(1, options) };
  }
  return { options, students: await userService.getStudents(1, options) };
}

const noUser: NotFoundDetails = {
  message: "This user doesn't exist.",
  back: { to: usersPaths.users, label: "Back to Users" },
};

// /admin/users/:userId
export async function userLoader({
  params,
}: LoaderFunctionArgs): Promise<UserData> {
  // Fetched first, since only students have tests.
  const user = await or404(userService.getUser(params.userId ?? ""), noUser);
  if (user.role === "admin") return { user };

  // 404s if the student was deleted in between.
  const tests = await or404(userService.getStudentTests(user.id, 1), noUser);
  return { user, tests };
}
