// Runs before every test file (see vite.config.js).
import "@testing-library/jest-dom/vitest"; // adds matchers like toBeDisabled()
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

// Vitest doesn't expose globals here, so Testing Library can't clean up on
// its own: unmount whatever each test rendered and undo any spies.
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
