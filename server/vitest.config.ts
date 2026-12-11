import { defineConfig } from "vitest/config";
import { TEST_DATABASE_URL } from "./test/testDatabase.ts";

export default defineConfig({
  test: {
    environment: "node",
    include: ["**/*.test.ts"],
    exclude: ["node_modules", "dist"],
    globalSetup: ["./test/globalSetup.ts"],
    setupFiles: ["./test/setup.ts"],
    // Set before the app loads, so they win over .env (dotenv never
    // overwrites a variable that's already set). Empty Mailtrap values mean
    // emails are printed, never sent.
    env: {
      NODE_ENV: "test",
      DATABASE_URL: TEST_DATABASE_URL,
      JWT_SECRET: "test-secret",
      MAILTRAP_EMAIL_HOST: "",
      MAILTRAP_EMAIL_PORT: "",
      MAILTRAP_EMAIL_USERNAME: "",
      MAILTRAP_EMAIL_PASSWORD: "",
    },
    // The test files share one database, so they run one at a time.
    fileParallelism: false,
  },
});
