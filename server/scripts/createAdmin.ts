import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { pool } from "../config/db.ts";
import { env } from "../config/env.ts";
import * as userModel from "../models/userModel.ts";
import { AppError } from "../utils/AppError.ts";
import { hashPassword } from "../utils/password.ts";
import {
  validEmail,
  validNewPassword,
  validUserName,
} from "../utils/validateAccount.ts";

// Adds one admin account to the database in DATABASE_URL, asking for the
// details. Run with `npm run create-admin`. Unlike the seed, it works in
// production: it's how the first admin gets made, since signing up always
// makes a student.

if (!input.isTTY) {
  throw new Error("Run this in a terminal, so it can ask for the details.");
}

// Asks until `check` accepts the answer. The checks are signup's, so they
// throw an AppError with the same message the form would show.
async function askUntilValid<T>(
  ask: () => Promise<string>,
  check: (answer: string) => T | Promise<T>,
): Promise<T> {
  for (;;) {
    try {
      return await check(await ask());
    } catch (error) {
      if (!(error instanceof AppError)) throw error;
      console.log(`  ${error.message}`);
    }
  }
}

// Asks a question, showing what's typed.
async function ask(question: string): Promise<string> {
  const rl = createInterface({ input, output });
  // Ctrl+C: quit, instead of leaving the question unanswered.
  rl.on("SIGINT", () => {
    output.write("\n");
    process.exit(130);
  });
  const answer = await rl.question(question);
  rl.close();
  return answer;
}

// Asks a question without showing what's typed, like `sudo` does. Raw mode
// hands over each key as it's pressed, so nothing is echoed.
function askHidden(question: string): Promise<string> {
  output.write(question);
  input.setRawMode(true);
  input.setEncoding("utf8");
  input.resume();

  let value = "";
  return new Promise((resolve) => {
    function onKey(keys: string) {
      for (const key of keys) {
        if (key === "\r" || key === "\n") {
          input.removeListener("data", onKey);
          input.setRawMode(false);
          input.pause();
          output.write("\n");
          resolve(value);
          return;
        }
        if (key === "\u0003") {
          // Ctrl+C, which raw mode would otherwise swallow.
          output.write("\n");
          process.exit(130);
        }
        if (key === "\u007f" || key === "\b") value = value.slice(0, -1);
        else value += key;
      }
    }
    input.on("data", onKey);
  });
}

// Which database this is about to change, without the password.
const url = new URL(env.databaseUrl);
console.log(
  `Adding an admin to "${url.pathname.slice(1)}" on ${url.hostname}.`,
);

try {
  const name = await askUntilValid(
    () => ask("Name: "),
    (answer) => validUserName(answer, "own"),
  );

  const email = await askUntilValid(
    () => ask("Email: "),
    async (answer) => {
      const valid = validEmail(answer);
      if (await userModel.getLogin(valid)) {
        throw new AppError("An account with this email already exists.", 409);
      }
      return valid;
    },
  );

  const password = await askUntilValid(
    () => askHidden("Password (hidden): "),
    async (answer) => {
      const valid = validNewPassword(answer, "password");
      if ((await askHidden("Password again: ")) !== valid) {
        throw new AppError("The passwords don't match. Try again.", 400);
      }
      return valid;
    },
  );

  const admin = await userModel.createUser({
    name,
    email,
    password: await hashPassword(password),
    role: "admin",
  });
  console.log(`Added ${admin.name} (${admin.email}) as an admin.`);
} finally {
  await pool.end();
}
