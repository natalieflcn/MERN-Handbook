import type { Request, Response } from "express";
import * as dashboardModel from "../models/dashboardModel.ts";
import * as userModel from "../models/userModel.ts";
import { AppError } from "../utils/AppError.ts";
import { confirmPassword } from "../utils/confirmPassword.ts";
import { buildDashboard } from "../utils/dashboard.ts";
import { logIn, logOut } from "../utils/loginCookie.ts";
import { hashPassword } from "../utils/password.ts";
import {
  validEmail,
  validNewPassword,
  validUserName,
} from "../utils/validateAccount.ts";

// The logged-in user's own account. requireLogin runs before all of these,
// so req.userId is always set. The "!" tells TypeScript that.

// GET /api/v1/me
export async function getMe(req: Request, res: Response) {
  const user = await getUserOr401(req.userId!);

  res.status(200).json({ status: "success", data: { data: user } });
}

// PATCH /api/v1/me: changes their name, email or both.
export async function updateMe(req: Request, res: Response) {
  const user = await getUserOr401(req.userId!);
  const body = req.body ?? {};

  const name =
    body.name === undefined ? user.name : validUserName(body.name, "own");
  const email = body.email === undefined ? user.email : validEmail(body.email);

  const updated = await userModel.updateUser(user.id, { name, email });
  res.status(200).json({ status: "success", data: { data: updated } });
}

// PATCH /api/v1/me/password. Logs them out everywhere else.
export async function updateMyPassword(req: Request, res: Response) {
  const userId = req.userId!;
  await confirmPassword(userId, req.body?.currentPassword, "currentPassword");
  const password = validNewPassword(req.body?.newPassword, "newPassword");

  await userModel.updatePassword(userId, await hashPassword(password));
  logIn(res, userId); // a new cookie, because the old one stopped working

  res.status(204).end();
}

// DELETE /api/v1/me: deletes their account, confirmed with their password.
export async function deleteMe(req: Request, res: Response) {
  const userId = req.userId!;
  await confirmPassword(userId, req.body?.password, "password");

  await userModel.deleteUser(userId);
  logOut(res);

  res.status(204).end();
}

// GET /api/v1/me/dashboard: a student's Dashboard.
export async function getMyDashboard(req: Request, res: Response) {
  const userId = req.userId!;
  const [sets, totals, times] = await Promise.all([
    dashboardModel.getSetScores(userId),
    dashboardModel.getTestTotals(userId),
    dashboardModel.getActivityTimes(userId),
  ]);

  const dashboard = { ...buildDashboard(sets, totals), ...times };
  res.status(200).json({ status: "success", data: { data: dashboard } });
}

// Only missing if the account was deleted a moment ago.
async function getUserOr401(id: string) {
  const user = await userModel.getUser(id);
  if (!user) throw new AppError("Log in to continue.", 401);
  return user;
}
