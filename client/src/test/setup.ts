// Runs before every test file (see vite.config.js).
import "@testing-library/jest-dom/vitest"; // adds matchers like toBeDisabled()
import { cleanup, configure } from "@testing-library/react";
import { afterEach, vi } from "vitest";

// Vitest doesn't expose globals here, so Testing Library can't clean up on
// its own: unmount whatever each test rendered and undo any spies.
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

// Pages are slow to query by role, so when every file runs at once a query can
// use up the default 1 s wait. Passing tests don't take longer; only a real
// failure does. (vite.config.js raises each test's limit to match.)
configure({ asyncUtilTimeout: 5_000 });

// jsdom doesn't scroll; this only stops it logging "not implemented".
window.scrollTo = () => {};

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

// Tests never call the real API, even if the server is running. One that
// needs a response stubs it.
vi.stubGlobal("fetch", () => Promise.reject(new Error("No API in tests")));
