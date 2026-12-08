import { createContext } from "react";

export type Role = "student" | "admin";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  // When the account was created, in ms since the epoch.
  joinedAt: number;
}

export interface AuthContextValue {
  user: User | null; // null = guest
  // Starts a session for a user the auth API returned (login, signup).
  login: (user: User) => void;
  logout: () => void;
  // Replaces the logged-in user's details after an account change.
  updateUser: (user: User) => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
