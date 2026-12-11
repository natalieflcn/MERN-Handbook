import type { Request, Response } from "express";
import * as adminUserModel from "../models/adminUserModel.ts";
import * as userModel from "../models/userModel.ts";
import { AppError } from "../utils/AppError.ts";
import { confirmPassword } from "../utils/confirmPassword.ts";
import { paginate } from "../utils/pagination.ts";
import { hashPassword } from "../utils/password.ts";
import { isId } from "../utils/validate.ts";
import {
  validEmail,
  validNewPassword,
  validUserName,
} from "../utils/validateAccount.ts";

// The admin Users pages. protect and restrictTo("admin") run
// before all of these.

type UserRequest = Request<{ userId: string }>;

// GET /api/v1/admin/users?role=&query=&sort=&direction=&page=: one page of
// students, or of admins with ?role=admin.
export async function getUsers(req: Request, res: Response) {
  const role = req.query.role === "admin" ? "admin" : "student";
  const query =
    typeof req.query.query === "string" ? req.query.query.trim() : "";
  // Newest first by default; names start at A.
  const { sort } = req.query;
  const fallback = sort === "name" ? "asc" : "desc";
  const direction =
    req.query.direction === "asc" || req.query.direction === "desc"
      ? req.query.direction
      : fallback;

  const total = await adminUserModel.countUsers(role, query);
  const pagination = paginate(req.query.page, total);
  const options = {
    query,
    direction,
    limit: pagination.pageSize,
    offset: (pagination.page - 1) * pagination.pageSize, // rows to skip
  } as const;

  const users =
    role === "admin"
      ? await adminUserModel.getAdmins({
          ...options,
          sort: sort === "name" || sort === "cards" ? sort : "joined",
        })
      : await adminUserModel.getStudents({
          ...options,
          sort: sort === "name" || sort === "score" ? sort : "joined",
        });

  res.status(200).json({
    status: "success",
    results: users.length,
    pagination,
    data: { data: users },
  });
}

// POST /api/v1/admin/users: creates an admin. Their name starts as the part
// of their email before the @, and they can change it later.
export async function createAdmin(req: Request, res: Response) {
  const email = validEmail(req.body?.email);
  const password = validNewPassword(req.body?.password, "password");

  const admin = await userModel.createUser({
    name: email.split("@")[0].slice(0, 60),
    email,
    password: await hashPassword(password),
    role: "admin",
  });

  res.status(201).json({ status: "success", data: { data: admin } });
}

// GET /api/v1/admin/users/:userId: a student with their stats, or an admin
// with what they've created.
export async function getUser(req: UserRequest, res: Response) {
  const { userId } = req.params;
  const user = isId(userId)
    ? ((await adminUserModel.getStudent(userId)) ??
      (await adminUserModel.getAdmin(userId)))
    : undefined;
  if (!user) throw new AppError("This user doesn't exist.", 404);

  const stats =
    user.role === "student" ? await adminUserModel.getStudentStats(userId) : {};

  res
    .status(200)
    .json({ status: "success", data: { data: { ...user, ...stats } } });
}

// GET /api/v1/admin/users/:userId/test-sessions?page=
export async function getStudentTests(req: UserRequest, res: Response) {
  const student = await getStudentOr404(req.params.userId);

  const total = await adminUserModel.countStudentTests(student.id);
  const pagination = paginate(req.query.page, total);
  const tests = await adminUserModel.getStudentTests(student.id, {
    limit: pagination.pageSize,
    offset: (pagination.page - 1) * pagination.pageSize,
  });

  res.status(200).json({
    status: "success",
    results: tests.length,
    pagination,
    data: { data: tests },
  });
}

// PATCH /api/v1/admin/users/:userId: changes a student's name, email or
// both.
export async function updateStudent(req: UserRequest, res: Response) {
  const student = await getStudentOr404(req.params.userId);
  const body = req.body ?? {};

  const name =
    body.name === undefined ? student.name : validUserName(body.name, "other");
  const email =
    body.email === undefined ? student.email : validEmail(body.email);

  await userModel.updateUser(student.id, { name, email });

  const updated = await getStudentOr404(student.id);
  res.status(200).json({ status: "success", data: { data: updated } });
}

// PATCH /api/v1/admin/users/:userId/password: gives a student a new
// password, which logs them out.
export async function updateStudentPassword(req: UserRequest, res: Response) {
  const student = await getStudentOr404(req.params.userId);
  const password = validNewPassword(req.body?.password, "password");

  await userModel.updatePassword(student.id, await hashPassword(password));

  res.status(204).end();
}

// DELETE /api/v1/admin/users/:userId: deletes a student, confirmed with the
// admin's own password.
export async function deleteStudent(req: UserRequest, res: Response) {
  const student = await getStudentOr404(req.params.userId);
  await confirmPassword(req.user!.id, req.body?.password, "password");

  await userModel.deleteUser(student.id);

  res.status(204).end();
}

// Admins count as missing here, so nobody can change or delete them.
async function getStudentOr404(id: string) {
  const student = isId(id) ? await adminUserModel.getStudent(id) : undefined;
  if (!student) throw new AppError("This student doesn't exist.", 404);
  return student;
}
