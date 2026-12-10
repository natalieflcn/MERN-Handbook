import { isRouteErrorResponse, useRouteError } from "react-router";
import ErrorPage from "../components/ui/ErrorPage";
import type { NotFoundDetails } from "./notFound";
import { useHomeLink } from "./useHomeLink";

// The page for anything a route throws. A 404 thrown with notFound() brings its own
// message and link back; anything else (another status, or a bug that threw)
// gets a generic message and a link to the user's home page.
//
// It shows wherever the nearest errorElement is: under "/" it fills the page
// below the nav, so it brings its own page-container. Inside a layout that
// already provides the column (SubjectLayout), pass `contained` to drop it.
function RouteError({ contained = false }: { contained?: boolean }) {
  const error = useRouteError();
  const homeLink = useHomeLink();
  const isNotFound = isRouteErrorResponse(error) && error.status === 404;
  const details = isNotFound
    ? (error.data as NotFoundDetails | undefined)
    : undefined;

  const title = isNotFound ? "Not Found" : "Something Went Wrong";

  const message =
    details?.message ??
    (isNotFound
      ? "This page doesn't exist."
      : "An unexpected error occurred. Please try again.");

  const back = details?.back ?? homeLink;

  return (
    <ErrorPage
      title={title}
      message={message}
      back={back}
      contained={contained}
    />
  );
}

export default RouteError;
