import bcrypt from "bcrypt";
import { createHash, randomBytes } from "node:crypto";

// Passwords are stored as hashes, which can't be turned back into the
// password. 12 is how slow hashing is, which makes guessing slow too.
export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export function isCorrectPassword(
  password: string,
  hash: string,
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// A random token for a password reset link.
export function makeResetToken(): string {
  return randomBytes(32).toString("hex");
}

// Only the token's hash is stored, so a leaked database has no usable
// links. A fast hash is fine, because nobody can guess a random token.
export function hashResetToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
