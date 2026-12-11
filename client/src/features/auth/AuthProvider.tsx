import { useCallback, useEffect, useState, type ReactNode } from "react";
import { onLoggedOut } from "../../services/apiClient";
import Spinner from "../../components/ui/Spinner";
import { AuthContext, type User } from "./AuthContext";
import * as authService from "./services/authService";

// Holds who is logged in. The login itself is a cookie JavaScript can't
// read, so when the app loads this asks the API who it belongs to. The app
// waits for the answer, because the guards and the nav depend on it.
//
// If the server can't be reached, the app runs as a guest with
// `unreachable` set: pages that don't need the server (Home, Resources)
// still work, and the others show an error inside the page (see
// ServerUnreachable and RouteError).
//
// `initialUser` skips that question. Only tests pass it.

// Who is logged in (null = guest), or the error if the server couldn't be
// reached.
function askServer(): Promise<User | null | Error> {
  return authService
    .getCurrentUser()
    .catch((error: unknown) =>
      error instanceof Error ? error : new Error(String(error)),
    );
}

function AuthProvider({
  children,
  initialUser,
}: {
  children: ReactNode;
  initialUser?: User | null;
}) {
  // undefined = not known yet, null = guest.
  const [user, setUser] = useState<User | null | undefined>(initialUser);
  const [unreachable, setUnreachable] = useState(false);

  useEffect(() => {
    // A request found that the login has expired. While the first question
    // is still unanswered, its own answer decides.
    onLoggedOut(() =>
      setUser((current) => (current === undefined ? current : null)),
    );
    return () => onLoggedOut(() => {});
  }, []);

  // The answer to "who is logged in?". If the server couldn't be reached,
  // carries on as a guest (or as whoever was logged in) and remembers why.
  const answered = useCallback((current: User | null | Error) => {
    if (current instanceof Error) {
      setUser((known) => known ?? null);
      setUnreachable(true);
    } else {
      setUser(current);
      setUnreachable(false);
    }
  }, []);

  // Asked once when the app loads (unless a test passed initialUser).
  const loading = user === undefined;
  useEffect(() => {
    if (!loading) return;
    let ignore = false;
    void askServer().then((current) => {
      if (!ignore) answered(current);
    });
    return () => {
      ignore = true;
    };
  }, [loading, answered]);

  // And again from a "Try again" button.
  const checkAgain = useCallback(async () => {
    answered(await askServer());
  }, [answered]);

  if (user === undefined) return <Spinner />;

  // Logging in or signing up reached the server, so it's back.
  const login = (next: User) => {
    setUser(next);
    setUnreachable(false);
  };
  const logout = () => setUser(null);
  const updateUser = (next: User) => setUser(next);

  return (
    <AuthContext.Provider
      value={{ user, unreachable, checkAgain, login, logout, updateUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export default AuthProvider;
