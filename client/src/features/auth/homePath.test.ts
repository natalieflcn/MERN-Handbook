import { describe, expect, it } from "vitest";
import { canReturnTo, homePathFor } from "./homePath";

describe("homePathFor", () => {
  it("sends admins to the admin dashboard and students to theirs", () => {
    expect(homePathFor("admin")).toBe("/admin/dashboard");
    expect(homePathFor("student")).toBe("/dashboard");
  });
});

describe("canReturnTo", () => {
  it("lets an admin return only to /admin and pages under it", () => {
    expect(canReturnTo("admin", "/admin")).toBe(true);
    expect(canReturnTo("admin", "/admin/")).toBe(true);
    expect(canReturnTo("admin", "/admin/account")).toBe(true);
    expect(canReturnTo("admin", "/admin/content/javascript/js-scope")).toBe(
      true,
    );
  });

  it("doesn't let an admin return to student or public pages", () => {
    for (const path of ["/", "/dashboard", "/test/react", "/account"]) {
      expect(canReturnTo("admin", path)).toBe(false);
    }
  });

  it("lets a student return to any page outside /admin", () => {
    for (const path of ["/", "/dashboard", "/test/react", "/account"]) {
      expect(canReturnTo("student", path)).toBe(true);
    }
  });

  it("doesn't let a student return to /admin pages", () => {
    for (const path of ["/admin", "/admin/", "/admin/dashboard"]) {
      expect(canReturnTo("student", path)).toBe(false);
    }
  });

  it("treats paths that only start with the letters 'admin' as non-admin pages", () => {
    expect(canReturnTo("admin", "/administrator")).toBe(false);
    expect(canReturnTo("admin", "/admins/list")).toBe(false);
    expect(canReturnTo("student", "/administrator")).toBe(true);
  });
});
