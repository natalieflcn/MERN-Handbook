import { homePathFor } from "../features/auth/homePath";
import { useAuth } from "../features/auth/useAuth";

// The error pages' way out: guests go home, students and admins to their
// own Dashboard.
export function useHomeLink() {
  const { user } = useAuth();
  return user
    ? { to: homePathFor(user.role), label: "Back to Dashboard" }
    : { to: "/", label: "Back to Home" };
}
