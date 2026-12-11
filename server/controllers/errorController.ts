import type { ErrorRequestHandler, RequestHandler } from "express";
import { env } from "../config/env.ts";
import { AppError } from "../utils/AppError.ts";

// No route matched the URL.
export const handleNotFound: RequestHandler = (req, _res, next) => {
  next(new AppError(`${req.method} ${req.path} doesn't exist.`, 404));
};

// Every error ends up here. Express knows it's the error handler because it
// takes four parameters, so `next` has to stay.
export const handleError: ErrorRequestHandler = (thrown, _req, res, next) => {
  // Part of a response is already sent, so let Express close the connection.
  if (res.headersSent) return next(thrown);

  const error = toAppError(thrown);
  const isOperational = error instanceof AppError;
  if (!isOperational) console.error(error);

  const statusCode = isOperational ? error.statusCode : 500;
  // A bug's message could reveal how the server works, so it's hidden in
  // production.
  const message =
    isOperational || !env.isProduction
      ? error.message
      : "Something went wrong.";

  res.status(statusCode).json({
    status: isOperational ? error.status : "error",
    message,
    field: isOperational ? error.field : undefined, // left out if undefined
    ...(!env.isProduction && { statusCode, isOperational, stack: error.stack }),
  });
};

// The message for each rule in the database against duplicates, and the form
// field it belongs to.
const DUPLICATES: Record<string, { message: string; field: string }> = {
  subjects_name_unique: {
    message: "A subject with this name already exists.",
    field: "name",
  },
  users_email_unique: {
    message: "An account with this email already exists.",
    field: "email",
  },
  sets_name_unique: {
    message: "This subject already has a set with this name.",
    field: "name",
  },
};

// Turns the library errors we expect into AppErrors. Anything else comes
// back as an ordinary error: a bug.
function toAppError(thrown: unknown): Error {
  if (!(thrown instanceof Error)) return new Error(String(thrown));
  if (thrown instanceof AppError) return thrown;

  // express.json() and the router mark a bad request with a 4xx status.
  const { type, status } = thrown as { type?: unknown; status?: unknown };
  if (type === "entity.parse.failed") {
    return new AppError("The request body isn't valid JSON.", 400);
  }
  if (typeof status === "number" && status >= 400 && status < 500) {
    return new AppError(thrown.message, status);
  }

  // Postgres's code for a duplicate. `constraint` is the rule it broke.
  const { code, constraint } = thrown as { code?: string; constraint?: string };
  if (code === "23505") {
    const duplicate = constraint ? DUPLICATES[constraint] : undefined;
    return new AppError(
      duplicate?.message ?? "This already exists.",
      409,
      duplicate?.field,
    );
  }
  return thrown;
}
