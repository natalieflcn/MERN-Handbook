import { env } from "../config/env.ts";

// TODO (deployment): send real emails. For now, development prints them in
// the terminal. Production doesn't, so that reset links stay out of its logs.
export async function sendEmail(to: string, subject: string, text: string) {
  if (env.isProduction) {
    console.error("No email was sent: sending email isn't set up yet.");
    return;
  }
  console.log(`\n--- Email to ${to}: ${subject} ---\n${text}\n---\n`);
}
