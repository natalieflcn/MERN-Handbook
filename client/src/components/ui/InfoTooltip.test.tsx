import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import InfoTooltip from "./InfoTooltip";

const setup = () => {
  render(<InfoTooltip label="About Things" text="What things are." />);
  const button = screen.getByRole("button", { name: "About Things" });
  // Hidden tooltips aren't in the accessibility tree, so find it by id.
  const tooltip = document.getElementById(button.getAttribute("aria-describedby")!)!;
  return { button, tooltip };
};

describe("InfoTooltip", () => {
  it("starts hidden, but already describes its button", () => {
    const { button, tooltip } = setup();
    expect(tooltip).toHaveAttribute("role", "tooltip");
    expect(tooltip).toHaveTextContent("What things are.");
    expect(tooltip).not.toBeVisible();
    expect(button).toHaveAccessibleDescription("What things are.");
  });

  it("shows on hover and hides when the pointer leaves", () => {
    const { button, tooltip } = setup();
    fireEvent.mouseEnter(button);
    expect(tooltip).toBeVisible();
    fireEvent.mouseLeave(button);
    expect(tooltip).not.toBeVisible();
  });

  it("shows on keyboard focus and hides on blur", () => {
    const { button, tooltip } = setup();
    fireEvent.focus(button);
    expect(tooltip).toBeVisible();
    fireEvent.blur(button);
    expect(tooltip).not.toBeVisible();
  });

  it("hides on Esc, and other keys leave it open", () => {
    const { button, tooltip } = setup();
    fireEvent.focus(button);
    fireEvent.keyDown(document, { key: "Enter" });
    expect(tooltip).toBeVisible();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(tooltip).not.toBeVisible();
  });

  it("gives each tooltip its own id", () => {
    render(
      <>
        <InfoTooltip label="A" text="a" />
        <InfoTooltip label="B" text="b" />
      </>,
    );
    expect(screen.getByRole("button", { name: "A" })).toHaveAccessibleDescription("a");
    expect(screen.getByRole("button", { name: "B" })).toHaveAccessibleDescription("b");
  });
});
