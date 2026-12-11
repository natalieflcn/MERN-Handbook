import type { CookieOptions, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.ts";

// The cookie that keeps a user logged in. It holds a JWT with only their
// id, signed so that nobody can change it.

export const LOGIN_COOKIE = "login";
const LOGIN_DAYS = 7;

const options: CookieOptions = {
  httpOnly: true, // JavaScript in the browser can't read it
  sameSite: "lax", // other sites can't send requests with it
  secure: env.isProduction, // HTTPS only; localhost doesn't use HTTPS
};

export function logIn(res: Response, userId: string) {
  const token = jwt.sign({ userId }, env.jwtSecret, {
    expiresIn: `${LOGIN_DAYS}d`,
  });
  res.cookie(LOGIN_COOKIE, token, {
    ...options,
    maxAge: LOGIN_DAYS * 24 * 60 * 60 * 1000,
  });
}

export function logOut(res: Response) {
  res.clearCookie(LOGIN_COOKIE, options);
}

// Who a token belongs to and when it was made (in seconds), or undefined if
// it's fake or has expired.
export function readToken(token: string) {
  try {
    const payload = jwt.verify(token, env.jwtSecret, { algorithms: ["HS256"] });
    if (typeof payload === "string") return undefined;
    return { userId: String(payload.userId), madeAt: payload.iat ?? 0 };
  } catch {
    return undefined;
  }
}
