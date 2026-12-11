import type { Request, Response } from "express";
import { env } from "../config/env.ts";
import * as passwordResetModel from "../models/passwordResetModel.ts";
import * as userModel from "../models/userModel.ts";
import { AppError } from "../utils/AppError.ts";
import { logIn, logOut } from "../utils/loginCookie.ts";
import {
  hashPassword,
  hashResetToken,
  isCorrectPassword,
  makeResetToken,
} from "../utils/password.ts";
import { sendEmail } from "../utils/sendEmail.ts";
import {
  validCurrentPassword,
  validEmail,
  validNewPassword,
  validUserName,
} from "../utils/validateAccount.ts";

// Signing up, logging in and out, and forgotten passwords.

// POST /api/v1/users: signs up a student and logs them in. The role isn't
// read from the request, so nobody can sign up as an admin.
export async function signUp(req: Request, res: Response) {
  const name = validUserName(req.body?.name, "own");
  const email = validEmail(req.body?.email);
  const password = validNewPassword(req.body?.password, "password");

  const user = await userModel.createUser({
    name,
    email,
    password: await hashPassword(password),
    role: "student",
  });

  logIn(res, user.id);
  res.status(201).json({ status: "success", data: { data: user } });
}

// POST /api/v1/login
export async function login(req: Request, res: Response) {
  const email = validEmail(req.body?.email);
  const password = validCurrentPassword(req.body?.password, "password");

  const account = await userModel.getLogin(email);
  if (!account || !(await isCorrectPassword(password, account.password))) {
    // The same message either way, so it doesn't reveal which was wrong.
    throw new AppError("Incorrect email or password.", 401);
  }

  logIn(res, account.id);
  const user = await userModel.getUser(account.id);
  res.status(200).json({ status: "success", data: { data: user } });
}

// POST /api/v1/logout
export function logout(_req: Request, res: Response) {
  logOut(res);
  res.status(204).end();
}

// POST /api/v1/password-reset: emails a reset link. Responds the same way
// if no account has the email, so it doesn't reveal who has one.
export async function requestPasswordReset(req: Request, res: Response) {
  const email = validEmail(req.body?.email);

  const account = await userModel.getLogin(email);
  if (account) {
    const token = makeResetToken();
    await passwordResetModel.createPasswordReset(
      account.id,
      hashResetToken(token),
    );
    await sendEmail(
      email,
      "Reset your password",
      `${env.clientOrigin}/reset-password?token=${token}`,
    );
  }

  res.status(204).end();
}

// PATCH /api/v1/password-reset/:token: sets a new password.
export async function resetPassword(
  req: Request<{ token: string }>,
  res: Response,
) {
  const password = validNewPassword(req.body?.password, "password");

  const worked = await passwordResetModel.usePasswordReset(
    hashResetToken(req.params.token),
    await hashPassword(password),
  );
  if (!worked) {
    throw new AppError(
      "This reset link has expired. Request a new one to continue.",
      400,
    );
  }

  res.status(204).end();
}
