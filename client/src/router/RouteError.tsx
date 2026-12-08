import { Link, isRouteErrorResponse, useRouteError } from "react-router";
import { FiArrowLeft } from "react-icons/fi";
import type { NotFoundDetails } from "./notFound";

// The one error page for the app. A 404 thrown with notFound() brings its own
// message and link back; anything else (another status, or a bug that threw)
// gets a generic message and a link home.
//
// It shows wherever the nearest errorElement is: under "/" it fills the page
// below the nav, so it brings its own page-container. Inside a layout that
// already provides the column (SubjectLayout), pass `contained` to drop it.
function RouteError({ contained = false }: { contained?: boolean }) {
  const error = useRouteError();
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

  const back = details?.back ?? { to: "/", label: "Back to home" };

  return (
    <div
      className={`flex flex-col gap-5 ${contained ? "" : "page-container py-10"}`}
    >
      <Link
        to={back.to}
        className="inline-flex items-center gap-2 rounded text-[14px] text-muted-100 hover:text-green-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-0"
      >
        <FiArrowLeft aria-hidden="true" />
        {back.label}
      </Link>

      <div>
        <h1 className="font-display text-3xl font-semibold text-light-0">
          {title}
        </h1>
        <p className="mt-2 text-muted-100">{message}</p>
      </div>
    </div>
  );
}

export default RouteError;
