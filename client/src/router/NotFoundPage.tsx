import ErrorPage from "../components/ui/ErrorPage";
import { useHomeLink } from "./useHomeLink";

// The page for a URL no route matches. (A URL that matches a route but
// names something missing, like an unknown subject, throws notFound() in
// its loader and shows RouteError instead.)
function NotFoundPage() {
  return (
    <ErrorPage
      title="Not Found"
      message="This page doesn't exist."
      back={useHomeLink()}
    />
  );
}

export default NotFoundPage;
