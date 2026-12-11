import { Navigate, Outlet, useLocation, type Location } from "react-router";
import { useAuth } from "../features/auth/useAuth";
import type { Role } from "../features/auth/AuthContext";
import {
  AFTER_SIGNUP_PATH,
  canReturnTo,
  homePathFor,
} from "../features/auth/homePath";
import MainLayout from "../components/layouts/MainLayout";
import ServerUnreachable from "./ServerUnreachable";

// Only lets users with `role` through. Guests go to /login (remembering where
// they were headed); logged-in users with the wrong role go to /unauthorized.

// If the server couldn't be reached to ask who is logged in, shows that
// error instead of sending them to /login. `outsideLayout` wraps it in the
// guest layout, for a guard that sits above its own layout (/admin).
//
// Note: this is UX only. Real enforcement must happen on the backend.
export function RequireRole({
  role,
  outsideLayout = false,
}: {
  role: Role;
  outsideLayout?: boolean;
}) {
  const { user, unreachable } = useAuth();
  const location = useLocation();

  if (!user && unreachable) {
    return outsideLayout ? (
      <MainLayout>
        <ServerUnreachable />
      </MainLayout>
    ) : (
      <ServerUnreachable />
    );
  }

  // replaces the current browser history instead of adding a new entry
  // stores location in navigation state, to potentially redirect the user back to protected route
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;

  if (user.role !== role) return <Navigate to="/unauthorized" replace />;

  return <Outlet />;
}

// Lets everyone through except users with `role`, who go to /unauthorized.
// Used for pages shared by guests and students that admins shouldn't use.
export function DenyRole({ role }: { role: Role }) {
  const { user } = useAuth();
  if (user?.role === role) return <Navigate to="/unauthorized" replace />;
  return <Outlet />;
}

// Login/signup/reset-password pages: logged-in users get sent to their home
// page, or back to the page RequireRole sent them away from (state.from).
//
// This is also how logging in redirects: Login only calls login(), and this
// guard sends the user on. Login navigating too would start a second,
// competing navigation.
export function GuestOnly() {
  const { user } = useAuth();
  const location = useLocation();

  if (user) {
    const from = (location.state as { from?: Location } | null)?.from;
    // Only a page this role may open. Otherwise their home page, except
    // that a student who has just signed up goes to Study.
    const to =
      from && canReturnTo(user.role, from.pathname)
        ? { pathname: from.pathname, search: from.search, hash: from.hash }
        : user.role === "student" && location.pathname === "/signup"
          ? AFTER_SIGNUP_PATH
          : homePathFor(user.role);
    return <Navigate to={to} replace />;
  }
  return <Outlet />;
}
