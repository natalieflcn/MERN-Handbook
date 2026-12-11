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
  // True when the server couldn't be reached to ask who is logged in. The
  // app then runs as a guest, and pages that need a login show an error
  // instead of sending the user to /login.
  unreachable: boolean;
  // Asks the server again who is logged in.
  checkAgain: () => Promise<void>;
  // Starts a session for a user the auth API returned (login, signup).
  login: (user: User) => void;
  logout: () => void;
  // Replaces the logged-in user's details after an account change.
  updateUser: (user: User) => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
