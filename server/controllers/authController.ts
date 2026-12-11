import type { Request, RequestHandler, Response } from "express";
import { env } from "../config/env.ts";
import * as passwordResetModel from "../models/passwordResetModel.ts";
import * as userModel from "../models/userModel.ts";
import { AppError } from "../utils/AppError.ts";
import {
  LOGIN_COOKIE,
  logIn,
  logOut,
  readToken,
} from "../utils/loginCookie.ts";
import {
  hashPassword,
  hashResetToken,
  isCorrectPassword,
  makeResetToken,
} from "../utils/password.ts";
import { passwordResetEmail, welcomeEmail } from "../utils/emails.ts";
import { sendEmail, type Email } from "../utils/sendEmail.ts";
import {
  validCurrentPassword,
  validEmail,
  validNewPassword,
  validUserName,
} from "../utils/validateAccount.ts";

// Signing up, logging in and out, forgotten passwords, and the middleware
// that decides who can use a route.

// ---- Middleware -------------------------------------------------------

type Role = "student" | "admin";

// For routes that need a login. Checks the JWT in the login cookie, then
// sets req.user (req.user.id and req.user.role), or stops with a 401.
export const protect: RequestHandler = async (req, _res, next) => {
  const user = await getLoggedInUser(req);
  if (!user) throw new AppError("Log in to continue.", 401);

  req.user = user;
  next();
};

// For routes that only some roles can use. Goes after protect, which sets
// req.user: router.get("/", protect, restrictTo("admin"), ...).
export function restrictTo(...roles: Role[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      throw new AppError("You don't have access to this.", 403);
    }
    next();
  };
}

// For routes that guests can use too, but that send logged-in users
// something different. Like protect, but lets guests through.
export const identifyUser: RequestHandler = async (req, _res, next) => {
  req.user = await getLoggedInUser(req);
  next();
};

// Who the login cookie belongs to, or undefined for a guest.
async function getLoggedInUser(req: Request) {
  const cookie: unknown = req.cookies[LOGIN_COOKIE];
  const token = typeof cookie === "string" ? readToken(cookie) : undefined;
  if (!token) return undefined;

  const user = await userModel.getLoginStatus(token.userId);
  if (!user) return undefined; // their account was deleted

  // Changing a password logs out everywhere else, so a cookie from before
  // the change doesn't count. JWTs store whole seconds, so compare those.
  const changedAt = Math.floor(user.passwordChangedAt.getTime() / 1000);
  if (token.madeAt < changedAt) return undefined;

  return { id: token.userId, role: user.role };
}

// ---- Routes -----------------------------------------------------------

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

  sendInBackground(welcomeEmail(user.email, user.name, env.clientOrigin));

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
    sendInBackground(
      passwordResetEmail(
        email,
        account.name,
        `${env.clientOrigin}/reset-password?token=${token}`,
        passwordResetModel.MINUTES_VALID,
      ),
    );
  }

  res.status(204).end();
}

// Sends an email without waiting for it. The response doesn't depend on
// it: a signup has already worked, and a reset request must take as long,
// and respond the same way, whether or not the email has an account.
// A failure is only logged, without the email itself (it holds the link).
function sendInBackground(email: Email) {
  sendEmail(email).catch((error: unknown) => {
    console.error(`Couldn't send "${email.subject}":`, error);
  });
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
