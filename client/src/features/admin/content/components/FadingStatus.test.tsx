import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { NOTICE_MS } from "../useNotice";
import FadingStatus from "./FadingStatus";

const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("FadingStatus", () => {
  it("shows the message at once with the fade, and clears it after 3 seconds, keeping the region", () => {
    render(<FadingStatus message="Card added." fadeKey="card-1" />);
    const region = screen.getByRole("status");
    expect(region).toHaveTextContent("Card added.");
    expect(screen.getByText("Card added.")).toHaveClass(
      "animate-fade-out-late",
    );

    advance(NOTICE_MS - 1);
    expect(region).toHaveTextContent("Card added.");
    advance(1);
    expect(screen.getByRole("status")).toBe(region);
    expect(region).toBeEmptyDOMElement();
  });

  it("shows the message again and restarts the 3 seconds for a new key", () => {
    const { rerender } = render(
      <FadingStatus message="Card added." fadeKey="card-1" />,
    );
    const firstText = screen.getByText("Card added.");
    advance(2000);
    rerender(<FadingStatus message="Card added." fadeKey="card-2" />);
    expect(screen.getByText("Card added.")).not.toBe(firstText);

    advance(2900);
    expect(screen.getByRole("status")).toHaveTextContent("Card added.");
    advance(100);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("shows the message for a new key after the last one cleared", () => {
    const { rerender } = render(
      <FadingStatus message="Card added." fadeKey="card-1" />,
    );
    advance(NOTICE_MS);
    rerender(<FadingStatus message="Card added." fadeKey="card-2" />);
    expect(screen.getByRole("status")).toHaveTextContent("Card added.");
  });

  it("keeps a cleared message hidden while the key stays the same", () => {
    const { rerender } = render(
      <FadingStatus message="Card added." fadeKey="card-1" />,
    );
    advance(NOTICE_MS);
    rerender(<FadingStatus message="Card added." fadeKey="card-1" />);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("shows nothing and runs no timer without a message", () => {
    render(<FadingStatus message={null} fadeKey="" />);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("hides the message at once when it's taken away", () => {
    const { rerender } = render(
      <FadingStatus message="Card added." fadeKey="card-1" />,
    );
    rerender(<FadingStatus message={null} fadeKey="" />);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    expect(vi.getTimerCount()).toBe(0);
  });
});
