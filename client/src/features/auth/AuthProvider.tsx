import { useEffect, useState, type ReactNode } from "react";
import { onLoggedOut } from "../../services/apiClient";
import { buttonClass } from "../../components/ui/buttonStyles";
import Spinner from "../../components/ui/Spinner";
import { AuthContext, type User } from "./AuthContext";
import * as authService from "./services/authService";

// Holds who is logged in. The login itself is a cookie JavaScript can't
// read, so when the app loads this asks the API who it belongs to. The app
// waits for the answer, because the guards and the nav depend on it.
//
// `initialUser` skips that question. Only tests pass it.
function AuthProvider({
  children,
  initialUser,
}: {
  children: ReactNode;
  initialUser?: User | null;
}) {
  // undefined = not known yet, null = guest.
  const [user, setUser] = useState<User | null | undefined>(initialUser);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    // A request found that the login has expired. While the first question
    // is still unanswered, its own answer decides.
    onLoggedOut(() =>
      setUser((current) => (current === undefined ? current : null)),
    );
    return () => onLoggedOut(() => {});
  }, []);

  // Runs at the start, and again after "Try again".
  const loading = user === undefined && !failed;
  useEffect(() => {
    if (!loading) return;
    let ignore = false;
    authService.getCurrentUser().then(
      (current) => {
        if (!ignore) setUser(current);
      },
      () => {
        if (!ignore) setFailed(true);
      },
    );
    return () => {
      ignore = true;
    };
  }, [loading]);

  if (loading) return <Spinner />;

  if (user === undefined) {
    return (
      <div
        role="alert"
        className="page-container flex flex-col items-start gap-5 py-10"
      >
        <div>
          <h1 className="font-display text-3xl font-semibold text-light-0">
            Couldn&apos;t Load
          </h1>
          <p className="mt-2 text-muted-100">
            We couldn&apos;t reach the server. Check your connection and try
            again.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setFailed(false)}
          className={buttonClass("primary")}
        >
          Try again
        </button>
      </div>
    );
  }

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
