import {
  ApiError,
  request,
  type ApiResponse,
} from "../../../services/apiClient";
import type { User } from "../AuthContext";
import { toUser, type ApiUser } from "./apiUser";

// Signing up, logging in and out, and forgotten passwords. The login is a
// cookie that JavaScript can't read; the browser sends it with each request.

// Who is logged in, or null for a guest.
export async function getCurrentUser(): Promise<User | null> {
  try {
    return toUser(await request<ApiResponse<ApiUser>>("/me"));
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) return null;
    throw err;
  }
}

export async function login(email: string, password: string): Promise<User> {
  return toUser(
    await request<ApiResponse<ApiUser>>("/login", {
      method: "POST",
      body: { email, password },
    }),
  );
}

// Creates a student account, which is logged in straight away.
export async function signup(
  name: string,
  email: string,
  password: string,
): Promise<User> {
  return toUser(
    await request<ApiResponse<ApiUser>>("/users", {
      method: "POST",
      body: { name, email, password },
    }),
  );
}

export async function logout(): Promise<void> {
  await request("/logout", { method: "POST" });
}

// Emails a reset link if the email has an account. Succeeds either way, so
// the page can't be used to find out which emails are registered.
export async function requestPasswordReset(email: string): Promise<void> {
  await request("/password-reset", { method: "POST", body: { email } });
}

// Sets a new password using the token from a reset link.
export async function resetPassword(
  token: string,
  password: string,
): Promise<void> {
  await request(`/password-reset/${encodeURIComponent(token)}`, {
    method: "PATCH",
    body: { password },
  });
}
