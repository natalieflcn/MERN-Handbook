import { rateLimit } from "express-rate-limit";
import { AppError } from "../utils/AppError.ts";

// Limits how many requests one IP address can make. Loading a page can take
// several requests, so this is generous: it stops scripts, not people.
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 500,
  // Tells the client its limit in the standard RateLimit headers.
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: (_req, _res, next) => {
    next(new AppError("Too many requests. Try again in a few minutes.", 429));
  },
});
