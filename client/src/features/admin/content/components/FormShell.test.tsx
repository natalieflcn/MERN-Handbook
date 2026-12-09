import { describe, expect, it, vi } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderRoutes } from "../../../../test/renderWithProviders";
import FormShell from "./FormShell";

// FormShell around two plain fields, on a route with a page for Cancel to
// go to.
async function renderShell({
  disabled,
  submitting = false,
}: {
  disabled?: boolean;
  submitting?: boolean;
}) {
  const onSubmit = vi.fn((e: { preventDefault: () => void }) =>
    e.preventDefault(),
  );
  await renderRoutes(
    [
      {
        path: "/form",
        element: (
          <FormShell
            onSubmit={onSubmit}
            formError={null}
            submitting={submitting}
            submitLabel="Add card"
            busyLabel="Adding…"
            cancelTo="/back"
            disabled={disabled}
          >
            <label>
              Question
              <textarea name="question" />
            </label>
            <label>
              Title
              <input name="title" type="text" />
            </label>
          </FormShell>
        ),
      },
      { path: "/back", element: <h1>Back page</h1> },
    ],
    { route: "/form" },
  );
  return { user: userEvent.setup(), onSubmit };
}

const question = () => screen.getByLabelText("Question");
const title = () => screen.getByLabelText("Title");
const submit = () => screen.getByRole("button", { name: "Add card" });
const form = () => question().closest("form") as HTMLFormElement;

describe("FormShell without disabled", () => {
  it("leaves the fields enabled so they can be typed in", async () => {
    const { user } = await renderShell({});
    expect(question()).toBeEnabled();
    expect(title()).toBeEnabled();
    await user.type(question(), "Q?");
    await user.type(title(), "T");
    expect(question()).toHaveValue("Q?");
    expect(title()).toHaveValue("T");
  });

  it("leaves the submit button without aria-disabled and calls onSubmit", async () => {
    const { user, onSubmit } = await renderShell({});
    expect(submit()).not.toHaveAttribute("aria-disabled");
    expect(submit()).toBeEnabled();
    await user.click(submit());
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("submits on Enter in a one-line field", async () => {
    const { user, onSubmit } = await renderShell({});
    await user.type(title(), "T{Enter}");
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("keeps the busy style, not the disabled style, while submitting", async () => {
    await renderShell({ submitting: true });
    const busy = screen.getByRole("button", { name: "Adding…" });
    expect(busy).toHaveAttribute("aria-disabled", "true");
    expect(busy).toHaveClass("aria-disabled:cursor-wait");
    expect(busy).not.toHaveClass("aria-disabled:cursor-not-allowed");
  });

  it("behaves the same with disabled={false}", async () => {
    const { user, onSubmit } = await renderShell({ disabled: false });
    expect(question()).toBeEnabled();
    expect(submit()).not.toHaveAttribute("aria-disabled");
    await user.click(submit());
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });
});

describe("FormShell with disabled", () => {
  it("disables every field so nothing can be typed", async () => {
    const { user } = await renderShell({ disabled: true });
    expect(question()).toBeDisabled();
    expect(title()).toBeDisabled();
    await user.type(question(), "Q?");
    await user.type(title(), "T");
    expect(question()).toHaveValue("");
    expect(title()).toHaveValue("");
  });

  it("marks the submit button aria-disabled, not natively disabled, with the not-allowed style", async () => {
    await renderShell({ disabled: true });
    expect(submit()).toHaveAttribute("aria-disabled", "true");
    expect(submit()).toBeEnabled();
    expect(submit()).toHaveClass(
      "aria-disabled:cursor-not-allowed",
      "aria-disabled:opacity-50",
    );
    expect(submit()).not.toHaveClass("aria-disabled:cursor-wait");
  });

  it("keeps the submit button focusable", async () => {
    await renderShell({ disabled: true });
    submit().focus();
    expect(submit()).toHaveFocus();
  });

  it("doesn't call onSubmit when the button is clicked", async () => {
    const { user, onSubmit } = await renderShell({ disabled: true });
    await user.click(submit());
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("doesn't call onSubmit when Enter is pressed on the focused button", async () => {
    const { user, onSubmit } = await renderShell({ disabled: true });
    submit().focus();
    await user.keyboard("{Enter}");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("doesn't call onSubmit when the form is submitted directly, and cancels the submit", async () => {
    const { onSubmit } = await renderShell({ disabled: true });
    const notCancelled = fireEvent.submit(form());
    expect(notCancelled).toBe(false);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("still lets Cancel go back", async () => {
    const { user } = await renderShell({ disabled: true });
    const cancel = screen.getByRole("link", { name: "Cancel" });
    expect(cancel).toHaveAttribute("href", "/back");
    await user.click(cancel);
    expect(
      await screen.findByRole("heading", { name: "Back page" }),
    ).toBeInTheDocument();
  });
});
