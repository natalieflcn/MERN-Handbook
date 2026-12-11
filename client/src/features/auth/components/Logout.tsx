import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import ErrorPage from "../../../components/ui/ErrorPage";
import Spinner from "../../../components/ui/Spinner";
import { useHomeLink } from "../../../router/useHomeLink";
import * as authService from "../services/authService";
import { useAuth } from "../useAuth";

// Visiting /logout logs out and sends the user back to the guest home. The
// API has to do it, since JavaScript can't delete the login cookie. If that
// fails, the user is still logged in, so this says so.
//
// logout() and navigate() run together, so React applies both at once and
// "/" renders with the user already logged out.
function Logout() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const homeLink = useHomeLink();
  const [failed, setFailed] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return; // one request, however often this runs
    started.current = true;

    authService.logout().then(
      () => {
        logout();
        navigate("/", { replace: true });
      },
      () => setFailed(true),
    );
  }, [logout, navigate]);

  if (!failed) return <Spinner />;

  return (
    <ErrorPage
      title="Couldn't Log Out"
      message="You're still logged in. Please try again."
      back={homeLink}
    />
  );
}

export default Logout;
