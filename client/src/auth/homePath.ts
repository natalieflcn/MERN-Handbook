import type { Role } from "./AuthContext";

// Where each role lands after logging in, or when visiting a guest-only page.
export function homePathFor(role: Role) {
  return role === "admin" ? "/admin/dashboard" : "/dashboard";
}
