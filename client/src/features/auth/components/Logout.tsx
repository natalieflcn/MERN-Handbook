import { useEffect } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../../../auth/useAuth";

// Visiting /logout clears the session and sends the user back to the guest home.
// logout() and navigate() run in the same effect, so React applies both together
// and "/" renders with the user already logged out.
function Logout() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    logout();
    navigate("/", { replace: true });
  }, [logout, navigate]);

  return null;
}

export default Logout;
