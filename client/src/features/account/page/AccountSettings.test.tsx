import { beforeEach, describe, expect, it } from "vitest";
import { act, screen, within } from "@testing-library/react";
import { renderAuthApp } from "../../../test/renderAuthApp";
import * as authApi from "../../auth/authApi";
import type { User } from "../../auth/AuthContext";

let student: User;

beforeEach(async () => {
  authApi.resetMockAccounts();
  student = {
    ...(await authApi.signup("Ada Lovelace", "ada@example.com", "pass1234")),
    joinedAt: new Date(2026, 10, 2).getTime(),
  };
});

const section = (name: string) => screen.getByRole("region", { name });

describe("Account Settings", () => {
  it("links back to the student dashboard above the heading", async () => {
    const { user, router } = renderAuthApp("/account", student);
    const back = screen.getByRole("link", { name: "Back to Dashboard" });
    expect(back).toHaveAttribute("href", "/dashboard");
    expect(
      screen.getByRole("heading", { level: 1, name: "Account Settings" }),
    ).toBeInTheDocument();
    expect(
      back.compareDocumentPosition(screen.getByRole("heading", { level: 1 })) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    await user.click(back);
    expect(
      await screen.findByRole("heading", { name: "Dashboard" }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/dashboard");
  });

  it("links back to the admin dashboard for admins", async () => {
    const admin = await authApi.createAdmin("root@example.com", "pass1234");
    const { user, router } = renderAuthApp("/admin/account", admin);
    const back = screen.getByRole("link", { name: "Back to Dashboard" });
    expect(back).toHaveAttribute("href", "/admin/dashboard");

    await user.click(back);
    expect(
      await screen.findByRole("heading", { name: "Admin dashboard" }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/admin/dashboard");
  });

  it("shows the name and email filled in, the join date, and no separate Email section", () => {
    renderAuthApp("/account", student);
    const profile = section("Profile");
    expect(within(profile).getByLabelText("Name")).toHaveValue("Ada Lovelace");
    expect(within(profile).getByLabelText("Email")).toHaveValue(
      "ada@example.com",
    );
    expect(
      within(profile).getByRole("button", { name: "Save changes" }),
    ).toBeInTheDocument();
    expect(profile).toHaveTextContent("JoinedNovember 2, 2026");
    expect(profile).not.toHaveTextContent("You log in with");
    expect(
      screen.queryByRole("region", { name: "Email" }),
    ).not.toBeInTheDocument();
  });

  it("checks both fields on submit and focuses the first one with a problem", async () => {
    const { user } = renderAuthApp("/account", student);
    const profile = section("Profile");
    const name = within(profile).getByLabelText("Name");
    const email = within(profile).getByLabelText("Email");
    const save = within(profile).getByRole("button", { name: "Save changes" });

    await user.clear(name);
    await user.clear(email);
    await user.type(email, "not-an-email");
    await user.click(save);
    expect(name).toHaveAccessibleDescription("Enter your name.");
    expect(name).toHaveAttribute("aria-invalid", "true");
    expect(email).toHaveAccessibleDescription(
      "Enter a valid email address, like name@example.com.",
    );
    expect(email).toHaveAttribute("aria-invalid", "true");
    expect(name).toHaveFocus();

    // With the name fixed, the email is the first problem left.
    await user.type(name, "Ada L.");
    await user.click(save);
    expect(name).not.toHaveAttribute("aria-invalid");
    expect(email).toHaveFocus();
    expect(within(profile).getByRole("status")).toBeEmptyDOMElement();

    // Nothing was saved.
    expect((await authApi.login("ada@example.com", "pass1234")).name).toBe(
      "Ada Lovelace",
    );
  });

  it("saves the name and email together and updates the logged-in user", async () => {
    const { user, router } = renderAuthApp("/account", student);
    const profile = section("Profile");
    const name = within(profile).getByLabelText("Name");
    const email = within(profile).getByLabelText("Email");

    await user.clear(name);
    await user.type(name, "  Ada L. ");
    await user.clear(email);
    await user.type(email, "new@example.com");
    await user.click(
      within(profile).getByRole("button", { name: "Save changes" }),
    );

    expect(await within(profile).findByRole("status")).toHaveTextContent(
      "Profile saved.",
    );
    // The fields keep what was saved instead of emptying.
    expect(name).toHaveValue("  Ada L. ");
    expect(email).toHaveValue("new@example.com");

    // Coming back to the page fills the fields from the updated user.
    await act(() => router.navigate("/dashboard"));
    await act(() => router.navigate("/account"));
    const reopened = section("Profile");
    expect(within(reopened).getByLabelText("Name")).toHaveValue("Ada L.");
    expect(within(reopened).getByLabelText("Email")).toHaveValue(
      "new@example.com",
    );

    // The account now logs in with the new email, and the old one is free.
    expect(await authApi.login("new@example.com", "pass1234")).toMatchObject({
      id: student.id,
      name: "Ada L.",
    });
    expect((await authApi.login("ada@example.com", "other")).id).not.toBe(
      student.id,
    );
  });

  it("saves a new name while keeping the same email", async () => {
    const { user } = renderAuthApp("/account", student);
    const profile = section("Profile");
    const name = within(profile).getByLabelText("Name");
    await user.clear(name);
    await user.type(name, "Ada L.");
    await user.click(
      within(profile).getByRole("button", { name: "Save changes" }),
    );

    expect(await within(profile).findByRole("status")).toHaveTextContent(
      "Profile saved.",
    );
    expect(within(profile).getByLabelText("Email")).not.toHaveAttribute(
      "aria-invalid",
    );
    expect((await authApi.login("ada@example.com", "pass1234")).name).toBe(
      "Ada L.",
    );
  });

  it("shows a taken email's error on the Email field and focuses it", async () => {
    await authApi.signup("Bob", "bob@example.com", "pass1234");
    const { user } = renderAuthApp("/account", student);
    const profile = section("Profile");
    const email = within(profile).getByLabelText("Email");

    await user.clear(email);
    await user.type(email, "bob@example.com");
    await user.click(
      within(profile).getByRole("button", { name: "Save changes" }),
    );

    expect(
      await within(profile).findByText(
        "An account with this email already exists.",
      ),
    ).toBeInTheDocument();
    expect(email).toHaveAccessibleDescription(
      "An account with this email already exists.",
    );
    expect(email).toHaveAttribute("aria-invalid", "true");
    expect(email).toHaveFocus();
    expect(within(profile).getByRole("status")).toBeEmptyDOMElement();
    expect(within(profile).queryByRole("alert")).not.toBeInTheDocument();
    expect((await authApi.login("ada@example.com", "pass1234")).id).toBe(
      student.id,
    );
  });

  it("hides Profile saved once the user types again", async () => {
    const { user } = renderAuthApp("/account", student);
    const profile = section("Profile");
    await user.click(
      within(profile).getByRole("button", { name: "Save changes" }),
    );
    expect(await within(profile).findByRole("status")).toHaveTextContent(
      "Profile saved.",
    );

    await user.type(within(profile).getByLabelText("Email"), "x");
    expect(within(profile).getByRole("status")).toBeEmptyDOMElement();
  });

  it("changes the password and clears every field", async () => {
    const { user } = renderAuthApp("/account", student);
    const password = section("Password");
    await user.type(
      within(password).getByLabelText("Current password"),
      "pass1234",
    );
    await user.type(
      within(password).getByLabelText("New password"),
      "newpass12",
    );
    await user.type(
      within(password).getByLabelText("Confirm new password"),
      "newpass12",
    );
    await user.click(
      within(password).getByRole("button", { name: "Change password" }),
    );

    expect(await within(password).findByRole("status")).toHaveTextContent(
      "Password changed.",
    );
    for (const label of [
      "Current password",
      "New password",
      "Confirm new password",
    ]) {
      expect(within(password).getByLabelText(label)).toHaveValue("");
    }
    expect((await authApi.login("ada@example.com", "newpass12")).id).toBe(
      student.id,
    );
  });

  it("says Confirm your password. when the confirmation is left empty", async () => {
    const { user } = renderAuthApp("/account", student);
    const password = section("Password");
    await user.type(
      within(password).getByLabelText("Current password"),
      "pass1234",
    );
    await user.type(
      within(password).getByLabelText("New password"),
      "newpass12",
    );
    await user.click(
      within(password).getByRole("button", { name: "Change password" }),
    );

    expect(
      within(password).getByLabelText("Confirm new password"),
    ).toHaveAccessibleDescription("Confirm your password.");
  });

  it("only offers Create Admin Account to admins", async () => {
    renderAuthApp("/account", student);
    expect(
      screen.queryByRole("region", { name: "Create Admin Account" }),
    ).not.toBeInTheDocument();
  });

  it("lets an admin create another admin who can log in", async () => {
    const admin = await authApi.createAdmin("root@example.com", "pass1234");
    const { user } = renderAuthApp("/admin/account", admin);
    const create = section("Create Admin Account");

    await user.type(
      within(create).getByLabelText("Admin email"),
      "grace@example.com",
    );
    await user.type(
      within(create).getByLabelText("Admin password"),
      "pass1234",
    );
    await user.type(
      within(create).getByLabelText("Confirm admin password"),
      "pass1234",
    );
    await user.click(
      within(create).getByRole("button", { name: "Create admin" }),
    );

    expect(await within(create).findByRole("status")).toHaveTextContent(
      "Admin account created for grace@example.com.",
    );
    expect(within(create).getByLabelText("Admin email")).toHaveValue("");
    expect((await authApi.login("grace@example.com", "pass1234")).role).toBe(
      "admin",
    );
  });

  it("deletes the account after confirming with the password, then logs out", async () => {
    const { user, router } = renderAuthApp("/account", student);
    const dialog = screen.getByRole("dialog", { hidden: true });
    expect(dialog).not.toHaveAttribute("open");

    await user.click(
      within(section("Delete Account")).getByRole("button", {
        name: "Delete account",
      }),
    );
    expect(dialog).toHaveAttribute("open");
    expect(dialog).toHaveAccessibleName("Delete your account?");

    // Cancel closes it without deleting.
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(dialog).not.toHaveAttribute("open");

    await user.click(
      within(section("Delete Account")).getByRole("button", {
        name: "Delete account",
      }),
    );
    await user.type(within(dialog).getByLabelText("Password"), "wrong");
    await user.click(
      within(dialog).getByRole("button", { name: "Delete account" }),
    );
    expect(
      await within(dialog).findByText("That password is incorrect."),
    ).toBeInTheDocument();

    await user.clear(within(dialog).getByLabelText("Password"));
    await user.type(within(dialog).getByLabelText("Password"), "pass1234");
    await user.click(
      within(dialog).getByRole("button", { name: "Delete account" }),
    );

    expect(
      await screen.findByRole("heading", { name: "Home" }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/");
    // The account is gone: logging in with that email starts a new one.
    expect((await authApi.login("ada@example.com", "other")).id).not.toBe(
      student.id,
    );
  });
  describe("Delete Account dialog reopened after closing", () => {
    async function openIt(user: ReturnType<typeof renderAuthApp>["user"]) {
      await user.click(
        within(section("Delete Account")).getByRole("button", {
          name: "Delete account",
        }),
      );
    }

    it("starts with an empty password and no error after Cancel", async () => {
      const { user } = renderAuthApp("/account", student);
      const dialog = screen.getByRole("dialog", { hidden: true });
      const password = () => within(dialog).getByLabelText("Password");
      await openIt(user);
      await user.type(password(), "wrong");
      await user.click(
        within(dialog).getByRole("button", { name: "Delete account" }),
      );
      expect(
        await within(dialog).findByText("That password is incorrect."),
      ).toBeInTheDocument();

      await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
      expect(dialog).not.toHaveAttribute("open");
      await openIt(user);
      expect(dialog).toHaveAttribute("open");
      expect(password()).toHaveValue("");
      expect(
        within(dialog).queryByText("That password is incorrect."),
      ).not.toBeInTheDocument();
      expect(password()).not.toHaveAttribute("aria-invalid");
    });

    it("drops a half-typed password after a backdrop click", async () => {
      const { user } = renderAuthApp("/account", student);
      const dialog = screen.getByRole("dialog", { hidden: true });
      await openIt(user);
      await user.type(within(dialog).getByLabelText("Password"), "half");
      await user.click(dialog);
      expect(dialog).not.toHaveAttribute("open");
      await openIt(user);
      expect(within(dialog).getByLabelText("Password")).toHaveValue("");
    });

    it("drops an Enter your password. error after Esc", async () => {
      const { user } = renderAuthApp("/account", student);
      const dialog = screen.getByRole("dialog", {
        hidden: true,
      }) as HTMLDialogElement;
      await openIt(user);
      await user.click(
        within(dialog).getByRole("button", { name: "Delete account" }),
      );
      expect(
        within(dialog).getByLabelText("Password"),
      ).toHaveAccessibleDescription("Enter your password.");
      // jsdom doesn't fire Esc's events, so do it by hand.
      act(() => dialog.close());
      await openIt(user);
      expect(
        within(dialog).getByLabelText("Password"),
      ).not.toHaveAccessibleDescription("Enter your password.");
    });
  });
});
