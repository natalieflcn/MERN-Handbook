import type { ApiResponse } from "../../../services/apiClient";
import type { Role, User } from "../AuthContext";

// A user as the API sends it, with the date as text.
export interface ApiUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  joinedAt: string;
}

// Turns the API's response into the User the app uses.
export function toUser({ data }: ApiResponse<ApiUser>): User {
  return { ...data.data, joinedAt: Date.parse(data.data.joinedAt) };
}
