import ErrorPage from "../components/ui/ErrorPage";

// The page for a URL no route matches. (A URL that matches a route but
// names something missing, like an unknown subject, throws notFound() in
// its loader and shows RouteError instead.) The home link suits everyone:
// "/" sends logged-in users to their own home page.
function NotFoundPage({
  back = { to: "/", label: "Back to home" },
}: {
  back?: { to: string; label: string };
}) {
  return (
    <ErrorPage
      title="Not Found"
      message="This page doesn't exist."
      back={back}
    />
  );
}

export default NotFoundPage;
