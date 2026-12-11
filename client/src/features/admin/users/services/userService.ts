import { request, type ApiResponse } from "../../../../services/apiClient";
import type { User } from "../../../auth/AuthContext";
import { toUser, type ApiUser } from "../../../auth/services/apiUser";
import type { Page } from "../../../content/types";
import { getOne, getPage, listQuery } from "../../services/adminRequests";
import type {
  AdminListOptions,
  AdminSummary,
  StudentListOptions,
  StudentProfileData,
  StudentSummary,
  StudentTest,
} from "../types";

// For admins: managing accounts. Only students can be changed or deleted;
// admins change their own accounts in Account Settings.

// The API sends dates as text.
type ApiStudent = Omit<StudentSummary, "joinedAt"> & { joinedAt: string };
type ApiAdmin = Omit<AdminSummary, "joinedAt"> & { joinedAt: string };
type ApiStudentProfile = Omit<
  StudentProfileData,
  "joinedAt" | "lastActiveAt"
> & { joinedAt: string; lastActiveAt: string | null };
type ApiTest = Omit<StudentTest, "endedAt"> & { endedAt: string };

// ---- Lists ------------------------------------------------------------

export async function getStudents(
  page: number,
  options: StudentListOptions,
): Promise<Page<StudentSummary>> {
  const students = await getPage<ApiStudent>(
    `${usersPath}?role=student&${listQuery(page, options)}`,
  );
  return { ...students, items: students.items.map(withMsJoined) };
}

export async function getAdmins(
  page: number,
  options: AdminListOptions,
): Promise<Page<AdminSummary>> {
  const admins = await getPage<ApiAdmin>(
    `${usersPath}?role=admin&${listQuery(page, options)}`,
  );
  return { ...admins, items: admins.items.map(withMsJoined) };
}

// ---- One user ---------------------------------------------------------

// A student with the figures for their profile, or an admin.
export async function getUser(
  userId: string,
): Promise<StudentProfileData | AdminSummary> {
  const user = await getOne<ApiStudentProfile | ApiAdmin>(userPath(userId));
  if (user.role === "admin") return withMsJoined(user);
  return {
    ...withMsJoined(user),
    lastActiveAt:
      user.lastActiveAt === null ? null : Date.parse(user.lastActiveAt),
  };
}

// Every test a student has finished, newest first.
export async function getStudentTests(
  userId: string,
  page: number,
): Promise<Page<StudentTest>> {
  const tests = await getPage<ApiTest>(
    `${userPath(userId)}/test-sessions?page=${page}`,
  );
  return {
    ...tests,
    items: tests.items.map((test) => ({
      ...test,
      endedAt: Date.parse(test.endedAt),
    })),
  };
}

export async function updateStudent(
  userId: string,
  name: string,
  email: string,
): Promise<void> {
  await request(userPath(userId), { method: "PATCH", body: { name, email } });
}

// Gives a student a new password, which logs them out.
export async function updateStudentPassword(
  userId: string,
  password: string,
): Promise<void> {
  await request(`${userPath(userId)}/password`, {
    method: "PATCH",
    body: { password },
  });
}

// Deletes a student and their history. The admin confirms it with their
// own password.
export async function deleteStudent(
  userId: string,
  adminPassword: string,
): Promise<void> {
  await request(userPath(userId), {
    method: "DELETE",
    body: { password: adminPassword },
  });
}

// Creates another admin account. The new admin logs in with
// this email and password and can change their name in Account Settings.
export async function createAdmin(
  email: string,
  password: string,
): Promise<User> {
  return toUser(
    await request<ApiResponse<ApiUser>>(usersPath, {
      method: "POST",
      body: { email, password },
    }),
  );
}

// ---- Helpers ----------------------------------------------------------

const usersPath = "/admin/users";

function userPath(userId: string) {
  return `${usersPath}/${encodeURIComponent(userId)}`;
}

// A user with their join date in ms since the epoch.
function withMsJoined<T extends { joinedAt: string }>(user: T) {
  return { ...user, joinedAt: Date.parse(user.joinedAt) };
}
