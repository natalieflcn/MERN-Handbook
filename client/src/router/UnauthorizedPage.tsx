import ErrorPage from "../components/ui/ErrorPage";
import { homePathFor } from "../features/auth/homePath";
import { useAuth } from "../features/auth/useAuth";

// /unauthorized, where the guards send logged-in users who open a page for
// the other role. Guests are sent to log in instead, so they only get here
// by typing the URL.
function UnauthorizedPage() {
  const { user } = useAuth();

  if (!user) {
    return (
      <ErrorPage
        title="Access Denied"
        message="You don't have access to this page."
        back={{ to: "/", label: "Back to home" }}
      />
    );
  }

  return (
    <ErrorPage
      title="Access Denied"
      message={
        user.role === "admin"
          ? "This page is for students."
          : "This page is for admins."
      }
      back={{ to: homePathFor(user.role), label: "Back to Dashboard" }}
    />
  );
}

export default UnauthorizedPage;
