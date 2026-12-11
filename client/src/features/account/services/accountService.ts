import { request, type ApiResponse } from "../../../services/apiClient";
import type { User } from "../../auth/AuthContext";
import { toUser, type ApiUser } from "../../auth/services/apiUser";

// The logged-in user's own account. The server knows who that is from the
// login cookie, so nothing here sends a user id.

export async function updateProfile(
  name: string,
  email: string,
): Promise<User> {
  return toUser(
    await request<ApiResponse<ApiUser>>("/me", {
      method: "PATCH",
      body: { name, email },
    }),
  );
}

// Logs them out everywhere else.
export async function changePassword(
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  await request("/me/password", {
    method: "PATCH",
    body: { currentPassword, newPassword },
  });
}

export async function deleteAccount(password: string): Promise<void> {
  await request("/me", { method: "DELETE", body: { password } });
}
