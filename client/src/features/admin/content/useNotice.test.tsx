import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router";
import { NOTICE_MS, useNotice } from "./useNotice";

// The hook reads the notice the page before sent from location.state, so
// it runs inside a MemoryRouter that starts with (or without) one.
function renderNotice(sent?: string) {
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <MemoryRouter
        initialEntries={[
          { pathname: "/", state: sent ? { notice: sent } : null },
        ]}
      >
        {children}
      </MemoryRouter>
    );
  }
  return renderHook(() => useNotice(), { wrapper: Wrapper });
}

const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("useNotice", () => {
  it("keeps a notice for 3 seconds", () => {
    expect(NOTICE_MS).toBe(3000);
  });

  it("starts with no notice when the page before sent none", () => {
    const { result } = renderNotice();
    expect(result.current[0]).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("shows the notice the page before sent, then clears it after 3 seconds", () => {
    const { result } = renderNotice("Subject created.");
    expect(result.current[0]).toMatchObject({ message: "Subject created." });

    advance(NOTICE_MS - 1);
    expect(result.current[0]?.message).toBe("Subject created.");
    advance(1);
    expect(result.current[0]).toBeNull();
  });

  it("shows a notice set on the page at once and clears it after 3 seconds", () => {
    const { result } = renderNotice();
    act(() => result.current[1]("Deleted Closures."));
    expect(result.current[0]?.message).toBe("Deleted Closures.");

    advance(2999);
    expect(result.current[0]?.message).toBe("Deleted Closures.");
    advance(1);
    expect(result.current[0]).toBeNull();
  });

  it("restarts the 3 seconds when a new notice comes before the old one clears", () => {
    const { result } = renderNotice("Changes saved.");
    advance(2000);
    act(() => result.current[1]("Deleted Closures."));

    // 4.9 s after the first notice, 2.9 s after the second.
    advance(2900);
    expect(result.current[0]?.message).toBe("Deleted Closures.");
    advance(100);
    expect(result.current[0]).toBeNull();
  });

  it("restarts the 3 seconds, with a new id, for the same text twice in a row", () => {
    const { result } = renderNotice();
    act(() => result.current[1]("Deleted card 3."));
    const first = result.current[0];
    advance(2000);
    act(() => result.current[1]("Deleted card 3."));
    const second = result.current[0];

    expect(second?.message).toBe("Deleted card 3.");
    expect(second?.id).not.toBe(first?.id);

    advance(2900);
    expect(result.current[0]?.message).toBe("Deleted card 3.");
    advance(100);
    expect(result.current[0]).toBeNull();
  });

  it("gives the first notice set on the page a different id from the one the page before sent", () => {
    const { result } = renderNotice("Card saved.");
    const sent = result.current[0];
    act(() => result.current[1]("Card saved."));
    expect(result.current[0]?.id).not.toBe(sent?.id);
  });

  it("shows a notice again after the last one cleared, and clears it too", () => {
    const { result } = renderNotice();
    act(() => result.current[1]("Deleted SQL."));
    advance(NOTICE_MS);
    expect(result.current[0]).toBeNull();

    act(() => result.current[1]("Deleted React."));
    expect(result.current[0]?.message).toBe("Deleted React.");
    advance(NOTICE_MS);
    expect(result.current[0]).toBeNull();
  });

  it("keeps a single timer running however many notices come", () => {
    const { result } = renderNotice("Changes saved.");
    act(() => result.current[1]("Deleted card 1."));
    act(() => result.current[1]("Deleted card 1."));
    expect(vi.getTimerCount()).toBe(1);
  });

  it("cancels the timer when the page goes away", () => {
    const { unmount } = renderNotice("Set created.");
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("keeps the same showNotice function across renders", () => {
    const { result } = renderNotice();
    const show = result.current[1];
    act(() => show("Deleted Closures."));
    expect(result.current[1]).toBe(show);
  });
});
