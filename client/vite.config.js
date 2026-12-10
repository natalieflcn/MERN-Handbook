import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],

  // Vitest (npm test). jsdom gives tests a browser-like document to render
  // components into; the setup file adds DOM matchers and cleans up after
  // each test.
  test: {
    environment: "jsdom",
    setupFiles: "./src/test/setup.ts",
    css: false,
    testTimeout: 30_000, // see asyncUtilTimeout in the setup file
  },
});
