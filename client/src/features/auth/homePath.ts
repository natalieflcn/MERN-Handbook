import type { Role } from "./AuthContext";

// Where each role lands after logging in, or when visiting a guest-only page.
export function homePathFor(role: Role) {
  return role === "admin" ? "/admin/dashboard" : "/dashboard";
}

// Where a new student lands after signing up. They have no scores for the
// Dashboard to show yet, so they start by picking something to study.
export const AFTER_SIGNUP_PATH = "/study";

// Whether a page someone was sent away from (to log in) is worth going back
// to with this role. Admins only use /admin pages; students use everything
// else. Without this, logging in as an admin after being sent away from
// /dashboard would go back there and end on /unauthorized.
export function canReturnTo(role: Role, pathname: string) {
  const isAdminPage = pathname === "/admin" || pathname.startsWith("/admin/");
  return role === "admin" ? isAdminPage : !isAdminPage;
}
