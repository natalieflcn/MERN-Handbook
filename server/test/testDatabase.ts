// The database the tests use: a local one of its own, emptied before every
// run. Tests never touch the database in .env (Neon, or the local `handbook`
// one with the seed data).
export const TEST_DATABASE_NAME = "handbook_test";
export const TEST_DATABASE_URL = `postgresql://localhost:5432/${TEST_DATABASE_NAME}`;

// Stops the tests if they would run against any other database, because
// they delete everything in it.
export function assertTestDatabase(url: string | undefined) {
  if (!url) throw new Error("DATABASE_URL isn't set for the tests.");
  const { hostname, pathname } = new URL(url);
  if (hostname !== "localhost" || pathname !== `/${TEST_DATABASE_NAME}`) {
    throw new Error(
      `Tests only run on localhost/${TEST_DATABASE_NAME}, not ${hostname}${pathname}.`,
    );
  }
}
