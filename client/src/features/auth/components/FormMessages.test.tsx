import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { FormStatus } from "./FormMessages";

describe("FormStatus", () => {
  it("keeps an empty status region in the page when there's no message", () => {
    render(<FormStatus message={null} />);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("shows the message without any animation when there's no fadeKey", () => {
    render(<FormStatus message="Saved." />);
    expect(screen.getByRole("status")).toHaveTextContent("Saved.");
    expect(screen.getByText("Saved.")).not.toHaveClass("animate-fade-out-late");
  });

  it("fades the message out when it has a fadeKey, including a key of 0", () => {
    render(<FormStatus message="Subject created." fadeKey={0} />);
    expect(screen.getByRole("status")).toHaveTextContent("Subject created.");
    expect(screen.getByText("Subject created.")).toHaveClass(
      "animate-fade-out-late",
    );
  });

  it("fades the message out with a string fadeKey too", () => {
    render(<FormStatus message="Card added." fadeKey="card-7" />);
    expect(screen.getByText("Card added.")).toHaveClass(
      "animate-fade-out-late",
    );
  });

  it("starts the fade over on a new key, keeping the same status region", () => {
    const { rerender } = render(
      <FormStatus message="Deleted card 3." fadeKey={1} />,
    );
    const region = screen.getByRole("status");
    const firstText = screen.getByText("Deleted card 3.");

    rerender(<FormStatus message="Deleted card 3." fadeKey={2} />);
    expect(screen.getByRole("status")).toBe(region);
    const secondText = screen.getByText("Deleted card 3.");
    expect(secondText).not.toBe(firstText);
    expect(secondText).toHaveClass("animate-fade-out-late");
  });

  it("empties the region, without removing it, when a fading message is cleared", () => {
    const { rerender } = render(
      <FormStatus message="Changes saved." fadeKey={0} />,
    );
    const region = screen.getByRole("status");
    rerender(<FormStatus message={null} />);
    expect(screen.getByRole("status")).toBe(region);
    expect(region).toBeEmptyDOMElement();
  });
});
