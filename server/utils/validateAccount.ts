import { AppError } from "./AppError.ts";

// Checks on account details. Like validate.ts, each returns the valid value
// or throws a 400, and the messages match the frontend's forms.

const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_BYTES = 72; // bcrypt ignores anything after this

// `whose` words the message: "own" for your own account, "other" for an
// admin changing a student's.
export function validUserName(value: unknown, whose: "own" | "other"): string {
  const name = typeof value === "string" ? value.trim() : "";
  if (!name) {
    const message = whose === "own" ? "Enter your name." : "Enter a name.";
    throw new AppError(message, 400, "name");
  }
  if (name.length > 60) {
    throw new AppError("Use 60 characters or fewer.", 400, "name");
  }
  return name;
}

export function validEmail(value: unknown): string {
  const email = typeof value === "string" ? value.trim() : "";
  if (!email) throw new AppError("Enter an email address.", 400, "email");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    throw new AppError(
      "Enter a valid email address, like name@example.com.",
      400,
      "email",
    );
  }
  return email;
}

// A password being chosen. `field` is the name of the form field.
export function validNewPassword(value: unknown, field: string): string {
  if (typeof value !== "string" || value === "") {
    throw new AppError("Enter a password.", 400, field);
  }
  if (value.length < MIN_PASSWORD_LENGTH) {
    throw new AppError(
      `Use at least ${MIN_PASSWORD_LENGTH} characters.`,
      400,
      field,
    );
  }
  if (Buffer.byteLength(value) > MAX_PASSWORD_BYTES) {
    throw new AppError("Use a shorter password.", 400, field);
  }
  return value;
}

// A password the user already has: only that it was filled in.
export function validCurrentPassword(value: unknown, field: string): string {
  if (typeof value !== "string" || value === "") {
    throw new AppError("Enter your password.", 400, field);
  }
  return value;
}
