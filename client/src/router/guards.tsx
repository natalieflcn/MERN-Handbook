import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "../features/auth/useAuth";
import type { Role } from "../features/auth/AuthContext";
import { homePathFor } from "../features/auth/homePath";

// Only lets users with `role` through. Guests go to /login (remembering where
// they were headed); logged-in users with the wrong role go to /unauthorized.

// Note: this is UX only. Real enforcement must happen on the backend.
export function RequireRole({ role }: { role: Role }) {
  const { user } = useAuth();
  const location = useLocation();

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

// Login/signup/reset-password pages: logged-in users get sent to their home page.
export function GuestOnly() {
  const { user } = useAuth();
  if (user) return <Navigate to={homePathFor(user.role)} replace />;
  return <Outlet />;
}
