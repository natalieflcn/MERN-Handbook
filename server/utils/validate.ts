import { AppError } from "./AppError.ts";

// Checks on what a request sent. Each returns the valid value or throws a
// 400 for the form field. The messages match the frontend's forms.

// Required text of at most `max` characters, without spaces at the ends.
function validText(value: unknown, field: string, max: number): string {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text) {
    const article = /^[aeiou]/.test(field) ? "an" : "a";
    throw new AppError(`Enter ${article} ${field}.`, 400, field);
  }
  if (text.length > max) {
    throw new AppError(
      `Keep the ${field} to ${max} characters or fewer.`,
      400,
      field,
    );
  }
  return text;
}

// The name and description of a subject or set.
export function validName(value: unknown): string {
  return validText(value, "name", 60);
}

export function validDescription(value: unknown): string {
  return validText(value, "description", 200);
}

// The two sides of a card.
export function validQuestion(value: unknown): string {
  return validText(value, "question", 300);
}

export function validAnswer(value: unknown): string {
  return validText(value, "answer", 1000);
}

// Whether a URL's id could be one. Postgres throws an error for ids that
// aren't numbers ("abc") or are too big, so check before asking it.
export function isId(value: string): boolean {
  return /^\d{1,18}$/.test(value);
}

export type ContentStatus = "draft" | "published";

export function validStatus(value: unknown): ContentStatus {
  if (value !== "draft" && value !== "published") {
    throw new AppError("The status must be draft or published.", 400, "status");
  }
  return value;
}
