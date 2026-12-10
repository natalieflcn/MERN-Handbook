import ErrorPage from "../components/ui/ErrorPage";
import { useAuth } from "../features/auth/useAuth";
import { useHomeLink } from "./useHomeLink";

const MESSAGES = {
  guest: "You don't have access to this page.",
  student: "This page is for admins.",
  admin: "This page is for students.",
};

// /unauthorized, where the guards send logged-in users who open a page for
// the other role. Guests are sent to log in instead, so they only get here
// by typing the URL.
function UnauthorizedPage() {
  const { user } = useAuth();

  return (
    <ErrorPage
      title="Access Denied"
      message={MESSAGES[user?.role ?? "guest"]}
      back={useHomeLink()}
    />
  );
}

export default UnauthorizedPage;
