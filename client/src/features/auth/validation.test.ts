import { describe, expect, it } from "vitest";
import {
  MAX_NAME_LENGTH,
  MIN_PASSWORD_LENGTH,
  validateConfirmPassword,
  validateCurrentPassword,
  validateEmail,
  validateName,
  validateNewPassword,
} from "./validation";

describe("validateName", () => {
  it("needs something besides spaces", () => {
    expect(validateName("")).toBe("Enter your name.");
    expect(validateName("   ")).toBe("Enter your name.");
    expect(validateName(" Ada ")).toBeNull();
  });

  it("allows up to the maximum length, ignoring outer spaces", () => {
    expect(validateName("a".repeat(MAX_NAME_LENGTH))).toBeNull();
    expect(validateName(` ${"a".repeat(MAX_NAME_LENGTH)} `)).toBeNull();
    expect(validateName("a".repeat(MAX_NAME_LENGTH + 1))).toMatch(/or fewer/);
  });

  it("says your name by default and for your own account", () => {
    expect(validateName("")).toBe("Enter your name.");
    expect(validateName("", "own")).toBe("Enter your name.");
    expect(validateName("  ", "own")).toBe("Enter your name.");
  });

  it("says a name, without your, for someone else's account", () => {
    expect(validateName("", "other")).toBe("Enter a name.");
    expect(validateName("   ", "other")).toBe("Enter a name.");
  });

  it("checks someone else's name the same way apart from the wording", () => {
    expect(validateName(" Sam ", "other")).toBeNull();
    expect(validateName("a".repeat(MAX_NAME_LENGTH), "other")).toBeNull();
    expect(validateName("a".repeat(MAX_NAME_LENGTH + 1), "other")).toBe(
      validateName("a".repeat(MAX_NAME_LENGTH + 1), "own"),
    );
    expect(validateName("a".repeat(MAX_NAME_LENGTH + 1), "other")).toBe(
      `Use ${MAX_NAME_LENGTH} characters or fewer.`,
    );
  });
});

describe("validateEmail", () => {
  it("needs a value", () => {
    expect(validateEmail("")).toBe("Enter an email address.");
    expect(validateEmail("  ")).toBe("Enter an email address.");
  });

  it.each(["ada", "ada@", "ada@example", "@example.com", "a da@example.com"])(
    "rejects %s",
    (email) => {
      expect(validateEmail(email)).toMatch(/valid email/);
    },
  );

  it.each(["ada@example.com", " ada@example.com ", "a.b+c@mail.example.co"])(
    "accepts %s",
    (email) => {
      expect(validateEmail(email)).toBeNull();
    },
  );
});

describe("validateCurrentPassword", () => {
  it("only needs a value, of any length", () => {
    expect(validateCurrentPassword("")).toBe("Enter your password.");
    expect(validateCurrentPassword("x")).toBeNull();
  });
});

describe("validateNewPassword", () => {
  it("needs the minimum length", () => {
    expect(validateNewPassword("")).toBe("Enter a password.");
    expect(validateNewPassword("x".repeat(MIN_PASSWORD_LENGTH - 1))).toMatch(
      /at least/,
    );
    expect(validateNewPassword("x".repeat(MIN_PASSWORD_LENGTH))).toBeNull();
  });
});

describe("validateConfirmPassword", () => {
  it("needs a value that matches exactly", () => {
    expect(validateConfirmPassword("secret12", "")).toBe(
      "Confirm your password.",
    );
    expect(validateConfirmPassword("secret12", "Secret12")).toBe(
      "Passwords don't match.",
    );
    expect(validateConfirmPassword("secret12", "secret12")).toBeNull();
  });

  it("says your password by default and for your own account", () => {
    expect(validateConfirmPassword("secret12", "", "own")).toBe(
      "Confirm your password.",
    );
    expect(validateConfirmPassword("", "")).toBe("Confirm your password.");
  });

  it("says the password, without your, for someone else's account", () => {
    expect(validateConfirmPassword("secret12", "", "other")).toBe(
      "Confirm the password.",
    );
    expect(validateConfirmPassword("", "", "other")).toBe(
      "Confirm the password.",
    );
  });

  it("checks someone else's confirmation the same way apart from the wording", () => {
    expect(validateConfirmPassword("secret12", "Secret12", "other")).toBe(
      "Passwords don't match.",
    );
    expect(validateConfirmPassword("secret12", "secret12", "other")).toBeNull();
  });
});
