import { describe, expect, it } from "vitest";
import { act, renderHook } from "@testing-library/react";
import type { FormEvent } from "react";
import { ApiError } from "../../../services/apiClient";
import { useAuthForm } from "./useAuthForm";

// A submit event with a form that has no inputs to focus.
function submitEvent() {
  return {
    preventDefault: () => {},
    currentTarget: document.createElement("form"),
  } as unknown as FormEvent<HTMLFormElement>;
}

function setup(onSubmit: () => Promise<void> = async () => {}) {
  return renderHook(() =>
    useAuthForm({
      initial: { password: "" },
      validate: (v) => ({
        password: v.password === "" ? "Enter your password." : null,
      }),
      onSubmit,
    }),
  );
}

describe("useAuthForm reset", () => {
  it("empties typed values", () => {
    const { result } = setup();
    act(() => result.current.field("password").onChange("half-typed"));
    expect(result.current.values.password).toBe("half-typed");

    act(() => result.current.reset());
    expect(result.current.values.password).toBe("");
    expect(result.current.field("password").value).toBe("");
  });

  it("clears a field error", async () => {
    const { result } = setup();
    await act(async () => result.current.handleSubmit(submitEvent()));
    expect(result.current.field("password").error).toBe("Enter your password.");

    act(() => result.current.reset());
    expect(result.current.field("password").error).toBeUndefined();
  });

  it("clears a form error", async () => {
    const { result } = setup(async () => {
      throw new ApiError("Something is wrong.", 400);
    });
    act(() => result.current.field("password").onChange("abc"));
    await act(async () => result.current.handleSubmit(submitEvent()));
    expect(result.current.formError).toBe("Something is wrong.");

    act(() => result.current.reset());
    expect(result.current.formError).toBeNull();
    expect(result.current.values.password).toBe("");
  });

  it("goes back to the starting values, not to empty ones", () => {
    const { result } = renderHook(() =>
      useAuthForm({
        initial: { name: "Sam Okafor", email: "sam@example.com" },
        validate: () => ({}),
        onSubmit: async () => {},
      }),
    );
    act(() => result.current.field("name").onChange("Sa"));
    act(() => result.current.field("email").onChange(""));

    act(() => result.current.reset());
    expect(result.current.values).toEqual({
      name: "Sam Okafor",
      email: "sam@example.com",
    });
  });

  it("checks the fields again on the next submit after a reset", async () => {
    const { result } = setup();
    await act(async () => result.current.handleSubmit(submitEvent()));
    act(() => result.current.reset());
    expect(result.current.field("password").error).toBeUndefined();

    await act(async () => result.current.handleSubmit(submitEvent()));
    expect(result.current.field("password").error).toBe("Enter your password.");
  });

  it("clears the succeeded flag", async () => {
    const { result } = setup();
    act(() => result.current.field("password").onChange("abc"));
    await act(async () => result.current.handleSubmit(submitEvent()));
    expect(result.current.succeeded).toBe(true);

    act(() => result.current.reset());
    expect(result.current.succeeded).toBe(false);
  });
});
