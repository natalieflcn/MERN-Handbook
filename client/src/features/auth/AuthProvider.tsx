import { useState, type ReactNode } from "react";
import { AuthContext, type User } from "./AuthContext";

// Holds who is logged in. The auth API (authApi.ts) checks credentials and
// returns the user; this only remembers them. Nothing is saved, so a page
// reload logs everyone out until the backend issues real sessions.
//
// `initialUser` starts the app logged in. Only tests pass it.
function AuthProvider({
  children,
  initialUser = null,
}: {
  children: ReactNode;
  initialUser?: User | null;
}) {
  const [user, setUser] = useState<User | null>(initialUser);

  const login = (next: User) => setUser(next);
  const logout = () => setUser(null);
  const updateUser = (next: User) => setUser(next);

  return (
    <AuthContext.Provider value={{ user, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export default AuthProvider;
