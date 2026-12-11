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

export const env = {
  isProduction: process.env.NODE_ENV === "production",
  port: readPort(),
  clientOrigin: process.env.CLIENT_ORIGIN ?? "http://localhost:5173",
  databaseUrl: readRequired("DATABASE_URL"),
  jwtSecret: readRequired("JWT_SECRET"),
  mailtrap: readMailtrap(),
};
