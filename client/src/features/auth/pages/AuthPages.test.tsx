import { beforeEach, describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { renderAuthApp } from "../../../test/renderAuthApp";
import { addAccount, getAccount, resetFakeApi } from "../../../test/fakeApi";

beforeEach(() => {
  resetFakeApi();
});

const field = (label: string) => screen.getByLabelText(label);
const submit = (name: string) => screen.getByRole("button", { name });

describe("Login", () => {
  it("shows an error under each empty field and focuses the first", async () => {
    const { user } = renderAuthApp("/login");
    await user.click(submit("Log in"));

    expect(field("Email")).toHaveAccessibleDescription(
      "Enter an email address.",
    );
    expect(field("Email")).toHaveAttribute("aria-invalid", "true");
    expect(field("Password")).toHaveAccessibleDescription(
      "Enter your password.",
    );
    expect(field("Email")).toHaveFocus();
  });

  it("keeps errors until the next submit, then clears the fixed ones", async () => {
    const { user } = renderAuthApp("/login");
    await user.type(field("Email"), "ada@");
    await user.click(submit("Log in"));
    expect(field("Email")).toHaveAccessibleDescription(/valid email/);

    await user.type(field("Email"), "example.com");
    expect(field("Email")).toHaveAccessibleDescription(/valid email/);

    await user.click(submit("Log in"));
    expect(field("Email")).not.toHaveAttribute("aria-invalid");
    expect(field("Password")).toHaveFocus();
  });

  it("logs a student in and lands on their dashboard", async () => {
    addAccount("Ada", "ada@example.com", "pass1234");
    const { user } = renderAuthApp("/login");
    await user.type(field("Email"), "ada@example.com");
    await user.type(field("Password"), "pass1234");
    await user.click(submit("Log in"));

    expect(
      await screen.findByRole("heading", { name: "Dashboard" }),
    ).toBeInTheDocument();
  });

  it("logs an admin in to the admin dashboard", async () => {
    addAccount("grace", "grace@example.com", "pass1234", "admin");
    const { user } = renderAuthApp("/login");
    await user.type(field("Email"), "grace@example.com");
    await user.type(field("Password"), "pass1234");
    await user.click(submit("Log in"));

    expect(
      await screen.findByRole("heading", { name: "Admin dashboard" }),
    ).toBeInTheDocument();
  });

  it("returns to the page that asked the guest to log in", async () => {
    addAccount("Ada", "ada@example.com", "pass1234");
    const { user, router } = renderAuthApp("/test/react");
    expect(router.state.location.pathname).toBe("/login");

    await user.type(field("Email"), "ada@example.com");
    await user.type(field("Password"), "pass1234");
    await user.click(submit("Log in"));

    expect(
      await screen.findByRole("heading", { name: "React tests" }),
    ).toBeInTheDocument();
  });

  it("keeps the search part of the page it returns to", async () => {
    addAccount("Ada", "ada@example.com", "pass1234");
    const { user, router } = renderAuthApp("/test/react?timer=60");
    expect(router.state.location.pathname).toBe("/login");

    await user.type(field("Email"), "ada@example.com");
    await user.type(field("Password"), "pass1234");
    await user.click(submit("Log in"));

    expect(
      await screen.findByRole("heading", { name: "React tests" }),
    ).toBeInTheDocument();
    expect(router.state.location.search).toBe("?timer=60");
  });

  it("sends an admin to the admin dashboard, not back to a student page that asked them to log in", async () => {
    addAccount("grace", "grace@example.com", "pass1234", "admin");
    const { user, router } = renderAuthApp("/dashboard");
    expect(router.state.location.pathname).toBe("/login");

    await user.type(field("Email"), "grace@example.com");
    await user.type(field("Password"), "pass1234");
    await user.click(submit("Log in"));

    expect(
      await screen.findByRole("heading", { name: "Admin dashboard" }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/admin/dashboard");
  });

  it("returns an admin to the admin page that asked them to log in", async () => {
    addAccount("grace", "grace@example.com", "pass1234", "admin");
    const { user, router } = renderAuthApp("/admin/account");
    expect(router.state.location.pathname).toBe("/login");

    await user.type(field("Email"), "grace@example.com");
    await user.type(field("Password"), "pass1234");
    await user.click(submit("Log in"));

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Account Settings",
      }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/admin/account");
  });

  it("sends a student to their dashboard, not back to an admin page that asked them to log in", async () => {
    addAccount("Ada", "ada@example.com", "pass1234");
    const { user, router } = renderAuthApp("/admin/dashboard");
    expect(router.state.location.pathname).toBe("/login");

    await user.type(field("Email"), "ada@example.com");
    await user.type(field("Password"), "pass1234");
    await user.click(submit("Log in"));

    expect(
      await screen.findByRole("heading", { name: "Dashboard" }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/dashboard");
  });

  it("says so when the password is wrong, and stays on the page", async () => {
    addAccount("Ada", "ada@example.com", "pass1234");
    const { user } = renderAuthApp("/login");
    await user.type(field("Email"), "ada@example.com");
    await user.type(field("Password"), "wrong-pass");
    await user.click(submit("Log in"));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Incorrect email or password.",
    );
    expect(screen.getByRole("heading", { name: "Log in" })).toBeInTheDocument();
  });

  it("shows and hides the password", async () => {
    const { user } = renderAuthApp("/login");
    expect(field("Password")).toHaveAttribute("type", "password");
    await user.click(screen.getByRole("button", { name: "Show password" }));
    expect(field("Password")).toHaveAttribute("type", "text");
    await user.click(screen.getByRole("button", { name: "Hide password" }));
    expect(field("Password")).toHaveAttribute("type", "password");
  });

  it("links to signup and forgot password", () => {
    renderAuthApp("/login");
    expect(screen.getByRole("link", { name: "Sign up" })).toHaveAttribute(
      "href",
      "/signup",
    );
    expect(
      screen.getByRole("link", { name: "Forgot password?" }),
    ).toHaveAttribute("href", "/forgot-password");
  });

  it("sends someone already logged in to their home page", async () => {
    const student = addAccount("Ada", "ada@example.com", "pass1234");
    renderAuthApp("/login", student);
    expect(
      await screen.findByRole("heading", { name: "Dashboard" }),
    ).toBeInTheDocument();
  });
});

describe("Signup", () => {
  it("says your name and your password when they're left empty", async () => {
    const { user } = renderAuthApp("/signup");
    await user.type(field("Password"), "pass1234");
    await user.click(submit("Create account"));

    expect(field("Name")).toHaveAccessibleDescription("Enter your name.");
    expect(field("Confirm password")).toHaveAccessibleDescription(
      "Confirm your password.",
    );
    expect(field("Name")).toHaveFocus();
  });

  it("checks the password length and that the confirmation matches", async () => {
    const { user } = renderAuthApp("/signup");
    await user.type(field("Name"), "Ada");
    await user.type(field("Email"), "ada@example.com");
    await user.type(field("Password"), "short");
    await user.type(field("Confirm password"), "shorter");
    await user.click(submit("Create account"));

    // The hint stays, with the error after it.
    expect(field("Password")).toHaveAccessibleDescription(
      "At least 8 characters. Use at least 8 characters.",
    );
    expect(field("Confirm password")).toHaveAccessibleDescription(
      "Passwords don't match.",
    );
    expect(field("Password")).toHaveFocus();
  });

  it("creates a student account, logs it in and opens Study", async () => {
    const { user } = renderAuthApp("/signup");
    await user.type(field("Name"), "Ada Lovelace");
    await user.type(field("Email"), "ada@example.com");
    await user.type(field("Password"), "pass1234");
    await user.type(field("Confirm password"), "pass1234");
    await user.click(submit("Create account"));

    expect(
      await screen.findByRole("heading", { name: "Study" }),
    ).toBeInTheDocument();
    expect(getAccount("ada@example.com")).toMatchObject({
      name: "Ada Lovelace",
      password: "pass1234",
      role: "student",
    });
  });

  it("puts a taken email's error on the email field", async () => {
    addAccount("Ada", "ada@example.com", "pass1234");
    const { user } = renderAuthApp("/signup");
    await user.type(field("Name"), "Someone");
    await user.type(field("Email"), "ada@example.com");
    await user.type(field("Password"), "pass1234");
    await user.type(field("Confirm password"), "pass1234");
    await user.click(submit("Create account"));

    expect(await screen.findByText(/already exists/)).toBeInTheDocument();
    expect(field("Email")).toHaveAttribute("aria-invalid", "true");
    expect(field("Email")).toHaveFocus();
  });
});

describe("Forgot password", () => {
  it("validates the email, then confirms without saying whether it exists", async () => {
    const { user } = renderAuthApp("/forgot-password");
    await user.type(field("Email"), "nope");
    await user.click(submit("Send reset link"));
    expect(field("Email")).toHaveAccessibleDescription(/valid email/);

    await user.clear(field("Email"));
    await user.type(field("Email"), "nobody@example.com");
    await user.click(submit("Send reset link"));

    const title = await screen.findByRole("heading", {
      name: "Check Your Email",
    });
    expect(title).toHaveFocus();
    expect(screen.getByText(/If there is an account registered to/)).toHaveTextContent(
      "nobody@example.com",
    );
    expect(
      screen.getByRole("link", { name: "Back to log in" }),
    ).toBeInTheDocument();
  });
});

describe("Reset password", () => {
  it("has no form without a token", () => {
    renderAuthApp("/reset-password");
    expect(
      screen.getByRole("heading", { name: "Link Invalid" }),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("New password")).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Request a new link" }),
    ).toHaveAttribute("href", "/forgot-password");
  });

  it("sets the new password and offers to log in", async () => {
    const { user } = renderAuthApp("/reset-password?token=abc");
    await user.type(field("New password"), "newpass12");
    await user.type(field("Confirm new password"), "newpass1");
    await user.click(submit("Reset password"));
    expect(field("Confirm new password")).toHaveAccessibleDescription(
      "Passwords don't match.",
    );

    await user.type(field("Confirm new password"), "2");
    await user.click(submit("Reset password"));
    expect(
      await screen.findByRole("heading", { name: "Password reset" }),
    ).toHaveFocus();
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login",
    );
  });

  it("explains an expired link", async () => {
    const { user } = renderAuthApp("/reset-password?token=expired");
    await user.type(field("New password"), "newpass12");
    await user.type(field("Confirm new password"), "newpass12");
    await user.click(submit("Reset password"));
    expect(await screen.findByRole("alert")).toHaveTextContent(/expired/);
  });
});
