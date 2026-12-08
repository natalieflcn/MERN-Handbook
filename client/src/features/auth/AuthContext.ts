import { createContext } from "react";

export type Role = "student" | "admin";

export interface User {
  id: string;
  name: string;
  role: Role;
}

export interface AuthContextValue {
  user: User | null; // null = guest
  login: () => void;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
