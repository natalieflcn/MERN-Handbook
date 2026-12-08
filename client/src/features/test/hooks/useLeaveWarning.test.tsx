import { afterEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { Link } from "react-router";
import { renderRoutes } from "../../../test/renderWithProviders";
import { useLeaveWarning } from "./useLeaveWarning";

// useBlocker needs a data router, so the hook runs in a small page with a
// link to leave by and a button to switch the warning off.
function Guarded({ initiallyOn }: { initiallyOn: boolean }) {
  const [on, setOn] = useState(initiallyOn);
  useLeaveWarning(on, "Leave?");
  return (
    <>
      <h1>Guarded</h1>
      <Link to="/elsewhere">Leave</Link>
      <button type="button" onClick={() => setOn(false)}>
        Turn off
      </button>
    </>
  );
}

function renderGuarded(initiallyOn = true) {
  return renderRoutes(
    [
      { path: "/", element: <Guarded initiallyOn={initiallyOn} /> },
      { path: "/elsewhere", element: <h1>Elsewhere</h1> },
    ],
    { route: "/" },
  );
}

// Fires a cancelable beforeunload and reports whether the page asked to
// stay (which makes the browser show its "Leave site?" dialog).
function asksBeforeUnload() {
  const event = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(event);
  return event.defaultPrevented;
}

const heading = () => screen.getByRole("heading", { level: 1 });

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useLeaveWarning", () => {
  it("asks before unloading while on, and stops once off or unmounted", async () => {
    const { unmount } = await renderGuarded();
    expect(asksBeforeUnload()).toBe(true);

    await userEvent.click(screen.getByRole("button", { name: "Turn off" }));
    expect(asksBeforeUnload()).toBe(false);

    unmount();
    expect(asksBeforeUnload()).toBe(false);
  });

  it("stays on the page when the user cancels an in-app navigation", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    await renderGuarded();

    await userEvent.click(screen.getByRole("link", { name: "Leave" }));
    expect(confirm).toHaveBeenCalledWith("Leave?");
    expect(heading()).toHaveTextContent("Guarded");
  });

  it("leaves when the user confirms", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    await renderGuarded();

    await userEvent.click(screen.getByRole("link", { name: "Leave" }));
    expect(await screen.findByRole("heading", { name: "Elsewhere" })).toBeInTheDocument();
  });

  it("doesn't ask while off", async () => {
    const confirm = vi.spyOn(window, "confirm");
    await renderGuarded(false);
    expect(asksBeforeUnload()).toBe(false);

    await userEvent.click(screen.getByRole("link", { name: "Leave" }));
    expect(confirm).not.toHaveBeenCalled();
    expect(await screen.findByRole("heading", { name: "Elsewhere" })).toBeInTheDocument();
  });
});
