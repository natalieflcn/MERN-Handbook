import { request, type ApiResponse } from "../../../../services/apiClient";
import type { User } from "../../../auth/AuthContext";
import { toUser, type ApiUser } from "../../../auth/services/apiUser";

// For admins: managing accounts.

// Creates another admin account. The new admin logs in with
// this email and password and can change their name in Account Settings.
export async function createAdmin(
  email: string,
  password: string,
): Promise<User> {
  return toUser(
    await request<ApiResponse<ApiUser>>("/admin/users", {
      method: "POST",
      body: { email, password },
    }),
  );
}
