import type { RequestHandler } from "express";
import * as userModel from "../models/userModel.ts";
import { AppError } from "../utils/AppError.ts";
import { LOGIN_COOKIE, readToken } from "../utils/loginCookie.ts";

// Runs on every request. Sets req.userId and req.userRole if the login
// cookie is valid. Otherwise it leaves them empty, so the visitor counts as
// a guest, and the checks below decide whether guests are allowed.
export const identifyUser: RequestHandler = async (req, _res, next) => {
  const cookie: unknown = req.cookies[LOGIN_COOKIE];
  const token = typeof cookie === "string" ? readToken(cookie) : undefined;
  if (!token) return next();

  const user = await userModel.getLoginStatus(token.userId);
  if (!user) return next(); // their account was deleted

  // Changing a password logs out everywhere else, so a cookie from before
  // the change doesn't count. JWTs store whole seconds, so compare those.
  const changedAt = Math.floor(user.passwordChangedAt.getTime() / 1000);
  if (token.madeAt < changedAt) return next();

  req.userId = token.userId;
  req.userRole = user.role;
  next();
};

export const requireLogin: RequestHandler = (req, _res, next) => {
  if (!req.userId) throw new AppError("Log in to continue.", 401);
  next();
};

export const requireStudent = requireRole("student");
export const requireAdmin = requireRole("admin");

function requireRole(role: "student" | "admin"): RequestHandler {
  return (req, _res, next) => {
    if (!req.userId) throw new AppError("Log in to continue.", 401);
    if (req.userRole !== role) {
      throw new AppError("You don't have access to this.", 403);
    }
    next();
  };
}
