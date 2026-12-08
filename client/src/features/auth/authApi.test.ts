import { beforeEach, describe, expect, it } from "vitest";
import * as api from "./authApi";
import { AuthError } from "./authApi";

beforeEach(() => {
  api.resetMockAccounts();
});

// Resolves to the AuthError a call rejects with, so tests can check its
// message and field.
async function errorFrom(promise: Promise<unknown>): Promise<AuthError> {
  try {
    await promise;
  } catch (err) {
    if (err instanceof AuthError) return err;
    throw err;
  }
  throw new Error("Expected the call to fail.");
}

describe("login", () => {
  it("creates an unknown email's account as a student, then requires its password", async () => {
    const user = await api.login("ada@example.com", "first-pass");
    expect(user).toMatchObject({
      name: "ada",
      email: "ada@example.com",
      role: "student",
    });

    expect(await api.login("ADA@example.com ", "first-pass")).toEqual(user);
    const err = await errorFrom(api.login("ada@example.com", "wrong-pass"));
    expect(err.message).toBe("Incorrect email or password.");
    expect(err.field).toBeUndefined();
  });

  it("makes an email containing admin an admin", async () => {
    expect((await api.login("admin@example.com", "x")).role).toBe("admin");
  });
});

describe("signup", () => {
  it("creates a student and refuses the same email twice, in any case", async () => {
    const user = await api.signup(
      " Ada Lovelace ",
      "ada@example.com",
      "pass1234",
    );
    expect(user).toMatchObject({ name: "Ada Lovelace", role: "student" });

    const err = await errorFrom(
      api.signup("Ada", "Ada@Example.com", "pass1234"),
    );
    expect(err.field).toBe("email");
  });

  it("can't be used to make an admin", async () => {
    expect((await api.signup("A", "admin@example.com", "pass1234")).role).toBe(
      "student",
    );
  });
});

describe("account changes", () => {
  it("saves a trimmed name and email together, keeping everything else", async () => {
    const user = await api.signup("Ada", "ada@example.com", "pass1234");
    expect(
      await api.updateProfile(user.id, "  Ada L.  ", "  new@example.com "),
    ).toEqual({ ...user, name: "Ada L.", email: "new@example.com" });
  });

  it("logs in with the new email afterwards and frees the old one", async () => {
    const user = await api.signup("Ada", "ada@example.com", "pass1234");
    await api.updateProfile(user.id, "Ada", "new@example.com");

    const relogged = await api.login("new@example.com", "pass1234");
    expect(relogged).toMatchObject({
      id: user.id,
      name: "Ada",
      email: "new@example.com",
    });
    // The old email is free again, so logging in with it makes a new account.
    expect((await api.login("ada@example.com", "other")).id).not.toBe(user.id);
  });

  it("allows keeping the same email, in any case, while changing the name", async () => {
    const user = await api.signup("Ada", "ada@example.com", "pass1234");
    expect(
      await api.updateProfile(user.id, "Ada L.", "ada@example.com"),
    ).toMatchObject({
      name: "Ada L.",
      email: "ada@example.com",
    });
    expect(
      (await api.updateProfile(user.id, "Ada L.", "ADA@Example.com")).id,
    ).toBe(user.id);
    expect((await api.login("ada@example.com", "pass1234")).id).toBe(user.id);
  });

  it("refuses an email that belongs to another account, on the email field", async () => {
    const user = await api.signup("Ada", "ada@example.com", "pass1234");
    await api.signup("Bob", "bob@example.com", "pass1234");

    const taken = await errorFrom(
      api.updateProfile(user.id, "Ada L.", " Bob@Example.com "),
    );
    expect(taken.message).toBe("An account with this email already exists.");
    expect(taken.field).toBe("email");

    // Nothing was saved, and Bob's account is untouched.
    expect(await api.login("ada@example.com", "pass1234")).toMatchObject({
      id: user.id,
      name: "Ada",
    });
    expect((await api.login("bob@example.com", "pass1234")).name).toBe("Bob");
  });

  it("keeps the account's password after the email changes", async () => {
    const user = await api.signup("Ada", "ada@example.com", "pass1234");
    await api.updateProfile(user.id, "Ada", "new@example.com");
    const err = await errorFrom(api.login("new@example.com", "wrong"));
    expect(err.message).toBe("Incorrect email or password.");
  });

  it("refuses an unknown user", async () => {
    const gone = await errorFrom(
      api.updateProfile("user-404", "Ada", "ada@example.com"),
    );
    expect(gone.message).toMatch(/no longer exists/);
  });

  it("changes the password only with the current one", async () => {
    const user = await api.signup("Ada", "ada@example.com", "pass1234");
    const err = await errorFrom(
      api.changePassword(user.id, "nope", "newpass12"),
    );
    expect(err.field).toBe("currentPassword");

    await api.changePassword(user.id, "pass1234", "newpass12");
    await errorFrom(api.login("ada@example.com", "pass1234"));
    expect((await api.login("ada@example.com", "newpass12")).id).toBe(user.id);
  });

  it("deletes the account only with its password", async () => {
    const user = await api.signup("Ada", "ada@example.com", "pass1234");
    const err = await errorFrom(api.deleteAccount(user.id, "nope"));
    expect(err.field).toBe("password");

    await api.deleteAccount(user.id, "pass1234");
    const gone = await errorFrom(
      api.updateProfile(user.id, "Ada", "ada@example.com"),
    );
    expect(gone.message).toMatch(/no longer exists/);
  });
});

describe("createAdmin", () => {
  it("creates an admin who can then log in, named from the email", async () => {
    const admin = await api.createAdmin("grace@example.com", "pass1234");
    expect(admin).toMatchObject({ name: "grace", role: "admin" });
    expect((await api.login("grace@example.com", "pass1234")).role).toBe(
      "admin",
    );

    const err = await errorFrom(
      api.createAdmin("grace@example.com", "pass1234"),
    );
    expect(err.field).toBe("email");
  });
});

describe("resetPassword", () => {
  it("fails only for the expired mock token", async () => {
    await expect(api.resetPassword("abc", "pass1234")).resolves.toBeUndefined();
    const err = await errorFrom(api.resetPassword("expired", "pass1234"));
    expect(err.field).toBeUndefined();
  });
});
