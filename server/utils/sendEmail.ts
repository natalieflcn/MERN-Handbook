import nodemailer from "nodemailer";
import { env } from "../config/env.ts";

// Sends an email. Only to Mailtrap's test inbox for now, which catches
// every email so none reaches a real address.
//
// TODO (deployment): send real emails through Resend in production.

export interface Email {
  to: string;
  subject: string;
  // Both versions: mail apps show the HTML, or the plain text if they can't.
  text: string;
  html: string;
}

const FROM = "SWE Handbook <no-reply@swehandbook.dev>";

// A transporter is nodemailer's connection settings for one mail server.
const mailtrap =
  env.mailtrap &&
  nodemailer.createTransport({
    host: env.mailtrap.host,
    port: env.mailtrap.port,
    auth: { user: env.mailtrap.user, pass: env.mailtrap.pass },
  });

export async function sendEmail(email: Email) {
  // Mailtrap's settings may be in production's .env too, but nothing is
  // sent there yet, and reset links stay out of its logs.
  if (env.isProduction) {
    console.error("No email was sent: sending email isn't set up yet.");
    return;
  }

  // Without Mailtrap, development prints the email in the terminal.
  if (!mailtrap) {
    console.log(
      `\n--- Email to ${email.to}: ${email.subject} ---\n${email.text}\n---\n`,
    );
    return;
  }

  // The mail options: who it's from and to, the subject and the body.
  await mailtrap.sendMail({ from: FROM, ...email });
}
