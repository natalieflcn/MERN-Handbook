import { AppError } from "./AppError.ts";

// Checks on finished tests and study sessions. The frontend always sends
// valid ones, so these messages are for developers.

const MAX_CLOCK_DIFFERENCE_MS = 5 * 60 * 1000;

// When a session started and ended. Dates can be ISO text or milliseconds.
export function validTimes(body: Record<string, unknown>) {
  const startedAt = validDate(body.startedAt, "startedAt");
  const endedAt = validDate(body.endedAt, "endedAt");
  if (endedAt < startedAt) {
    throw new AppError("A session can't end before it starts.", 400);
  }
  // The student's clock might be a little ahead of the server's.
  if (endedAt.getTime() > Date.now() + MAX_CLOCK_DIFFERENCE_MS) {
    throw new AppError("A session can't end in the future.", 400);
  }
  return { startedAt, endedAt };
}

function validDate(value: unknown, name: string): Date {
  const date =
    typeof value === "string" || typeof value === "number"
      ? new Date(value)
      : undefined;
  if (!date || Number.isNaN(date.getTime())) {
    throw new AppError(`${name} must be a date.`, 400);
  }
  return date;
}

export function validTimer(value: unknown): number {
  if (!isWholeNumber(value, 10, 300)) {
    throw new AppError(
      "timerSeconds must be a whole number from 10 to 300.",
      400,
    );
  }
  return value;
}

export interface TestAnswer {
  cardId: string;
  grade: number;
  expired: boolean;
  clockMs: number;
}

// A test's answers, in the order the questions were asked.
export function validAnswers(
  value: unknown,
  timerSeconds: number,
): TestAnswer[] {
  if (!Array.isArray(value) || value.length < 1 || value.length > 30) {
    throw new AppError("responses must be a list of 1 to 30 answers.", 400);
  }
  const answers = value.map((item: unknown) => validAnswer(item, timerSeconds));
  if (new Set(answers.map((a) => a.cardId)).size !== answers.length) {
    throw new AppError("A test can't ask the same card twice.", 400);
  }
  return answers;
}

function validAnswer(value: unknown, timerSeconds: number): TestAnswer {
  const { cardId, grade, expired, clockMs } = (value ?? {}) as Record<
    string,
    unknown
  >;
  if (
    typeof cardId !== "string" ||
    !isWholeNumber(grade, 1, 4) ||
    typeof expired !== "boolean" ||
    (expired && grade !== 1) ||
    typeof clockMs !== "number" ||
    !(clockMs >= 0)
  ) {
    throw new AppError("One of the test's answers isn't valid.", 400);
  }
  // An expired question ran the whole timer, whatever was sent. Otherwise
  // the timer can overrun by a moment, which doesn't count.
  const maxClockMs = timerSeconds * 1000;
  return {
    cardId,
    grade,
    expired,
    clockMs: expired ? maxClockMs : Math.min(Math.round(clockMs), maxClockMs),
  };
}

function isWholeNumber(
  value: unknown,
  min: number,
  max: number,
): value is number {
  return (
    Number.isInteger(value) && Number(value) >= min && Number(value) <= max
  );
}
