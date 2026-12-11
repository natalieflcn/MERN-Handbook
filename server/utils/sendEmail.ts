import nodemailer from "nodemailer";
import { env } from "../config/env.ts";

// Sends an email. In production, through Brevo to the real address. In
// development, to Mailtrap's test inbox, which catches every email so none
// reaches a real address.

export interface Email {
  to: string;
  subject: string;
  // Both versions: mail apps show the HTML, or the plain text if they can't.
  text: string;
  html: string;
}

// The same for every Brevo account, so they aren't in .env.
const BREVO_HOST = "smtp-relay.brevo.com";
const BREVO_PORT = 587;

// A transporter is nodemailer's connection settings for one mail server.
function makeTransporter() {
  if (env.isProduction && env.brevo) {
    return nodemailer.createTransport({
      host: BREVO_HOST,
      port: BREVO_PORT,
      // Port 587 starts unencrypted and then switches to encryption. This
      // refuses to send if that switch fails, so passwords and reset links
      // never travel unencrypted.
      requireTLS: true,
      auth: { user: env.brevo.login, pass: env.brevo.key },
    });
  }
  // Mailtrap's settings may be in production's .env too, but must never be
  // used there: real users' emails would vanish into the test inbox.
  if (!env.isProduction && env.mailtrap) {
    return nodemailer.createTransport({
      host: env.mailtrap.host,
      port: env.mailtrap.port,
      auth: { user: env.mailtrap.user, pass: env.mailtrap.pass },
    });
  }
  return undefined;
}

const transporter = makeTransporter();

export async function sendEmail(email: Email) {
  // Without Mailtrap, development prints the email in the terminal.
  // (Production always has Brevo: env.ts refuses to start without it.)
  if (!transporter) {
    console.log(
      `\n--- Email to ${email.to}: ${email.subject} ---\n${email.text}\n---\n`,
    );
    return;
  }

  // The mail options: who it's from and to, the subject and the body.
  await transporter.sendMail({ from: env.emailFrom, ...email });
}
