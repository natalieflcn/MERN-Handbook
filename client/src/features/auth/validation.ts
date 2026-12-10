// Checks for the auth and account forms. Each returns the message to show
// under the field, or null when the value is fine. The server repeats these
// checks; these exist so mistakes show up before a request is sent.

export const MIN_PASSWORD_LENGTH = 8;
export const MAX_NAME_LENGTH = 60;

// Loose on purpose: something@something.something, no spaces. The real
// test of an email is whether mail arrives.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Whose account the form changes: "own" (signup, Account Settings) or
// "other" (an admin editing a student), which words a message without
// "your": "Enter a name." instead of "Enter your name.".
export type Whose = "own" | "other";

export function validateName(
  name: string,
  whose: Whose = "own",
): string | null {
  const trimmed = name.trim();
  if (trimmed === "") {
    return whose === "own" ? "Enter your name." : "Enter a name.";
  }
  if (trimmed.length > MAX_NAME_LENGTH) {
    return `Use ${MAX_NAME_LENGTH} characters or fewer.`;
  }
  return null;
}

export function validateEmail(email: string): string | null {
  const trimmed = email.trim();
  if (trimmed === "") return "Enter an email address.";
  if (!EMAIL_PATTERN.test(trimmed)) {
    return "Enter a valid email address, like name@example.com.";
  }
  return null;
}

// For a password the user already has (login, confirming who they are):
// only that it was filled in. Its length rules may have changed since.
export function validateCurrentPassword(password: string): string | null {
  return password === "" ? "Enter your password." : null;
}

// For a password being chosen (signup, reset, change).
export function validateNewPassword(password: string): string | null {
  if (password === "") return "Enter a password.";
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  return null;
}

export function validateConfirmPassword(
  password: string,
  confirm: string,
  whose: Whose = "own",
): string | null {
  if (confirm === "") {
    return whose === "own" ? "Confirm your password." : "Confirm the password.";
  }
  if (confirm !== password) return "Passwords don't match.";
  return null;
}
