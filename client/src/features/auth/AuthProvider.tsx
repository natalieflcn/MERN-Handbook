import { useState, type ReactNode } from "react";
import { AuthContext, type Role, type User } from "./AuthContext";

const MOCK_USERS: Record<Role, User> = {
  student: { id: "user1", name: "Sample Student", role: "student" },
  admin: { id: "admin1", name: "Sample Admin", role: "admin" },
};

// Change this to MOCK_USERS.admin to test the admin experience.
const currentUser: User = MOCK_USERS.student;

function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  const login = () => {
    setUser(currentUser);
  };

  const logout = () => {
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export default AuthProvider;
