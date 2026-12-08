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

// jsdom has <dialog> but not its methods. These stand-ins only toggle `open`
// (and fire "close"), which is enough to test that a dialog opens and
// closes; focus trapping and the backdrop are the browser's job.
HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
  this.open = true;
};
HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
  this.open = false;
  this.dispatchEvent(new Event("close"));
};
