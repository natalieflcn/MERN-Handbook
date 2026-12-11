import { rateLimit } from "express-rate-limit";
import type { RequestHandler } from "express";
import { AppError } from "../utils/AppError.ts";

const tooManyRequests: RequestHandler = (_req, _res, next) => {
  next(new AppError("Too many requests. Try again in a few minutes.", 429));
};

// Limits how many requests one IP address can make. Loading a page can take
// several requests, so this is generous: it stops scripts, not people.
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 500,
  // Tells the client its limit in the standard RateLimit headers.
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: tooManyRequests,
});

// Stops password guessing. Only failed logins count, and there's room for a
// whole class sharing one IP address.
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: tooManyRequests,
});

// Stops someone filling a person's inbox with reset emails.
export const resetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: tooManyRequests,
});
