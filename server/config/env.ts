import { config } from "dotenv";

// Every environment variable the server uses, read and checked in one place.
// Other files import `env` instead of reading process.env themselves.

// Copies the variables in .env into process.env. Variables that are already
// set win, so a hosting service's own settings override the file.
config({ quiet: true });

function readPort(): number {
  const value = process.env.PORT ?? "3000";
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`PORT must be a number from 1 to 65535, not "${value}".`);
  }
  return port;
}

function readRequired(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is missing. Add it to server/.env.`);
  return value;
}

// Mailtrap's test inbox, for development: it catches every email, so none
// reaches a real address. Undefined unless all four variables are set.
function readMailtrap() {
  const host = process.env.MAILTRAP_EMAIL_HOST;
  const port = Number(process.env.MAILTRAP_EMAIL_PORT);
  const user = process.env.MAILTRAP_EMAIL_USERNAME;
  const pass = process.env.MAILTRAP_EMAIL_PASSWORD;
  if (!host || !port || !user || !pass) return undefined;
  return { host, port, user, pass };
}

const isProduction = process.env.NODE_ENV === "production";
// Set by vitest.config.ts.
const isTest = process.env.NODE_ENV === "test";

// Brevo, which sends the real emails in production. Required there, so a
// missing value stops the server at deployment, not at the first password
// reset. Development doesn't use it.
function readBrevo() {
  const login = process.env.BREVO_SMTP_LOGIN;
  const key = process.env.BREVO_SMTP_KEY;
  if (login && key) return { login, key };
  if (isProduction) {
    throw new Error("BREVO_SMTP_LOGIN and BREVO_SMTP_KEY are both needed.");
  }
  return undefined;
}

// Who emails come from, like "SWE Handbook <no-reply@example.com>".
function readEmailFrom(): string {
  if (isProduction) return readRequired("EMAIL_FROM");
  return process.env.EMAIL_FROM ?? "SWE Handbook <no-reply@example.com>";
}

export const env = {
  isProduction,
  isTest,
  port: readPort(),
  clientOrigin: process.env.CLIENT_ORIGIN ?? "http://localhost:5173",
  databaseUrl: readRequired("DATABASE_URL"),
  jwtSecret: readRequired("JWT_SECRET"),
  mailtrap: readMailtrap(),
  brevo: readBrevo(),
  emailFrom: readEmailFrom(),
};
