import {
  isRouteErrorResponse,
  useRevalidator,
  useRouteError,
} from "react-router";
import { buttonClass } from "../components/ui/buttonStyles";
import ErrorPage from "../components/ui/ErrorPage";
import { useAuth } from "../features/auth/useAuth";
import { ApiError } from "../services/apiClient";
import type { NotFoundDetails } from "./notFound";
import { useHomeLink } from "./useHomeLink";

// The page for anything a route throws. A 404 thrown with notFound() brings its own
// message and link back. A failed API request says so and can be tried again. Anything else (another status, or a bug that threw)
// gets a generic message and a link to the user's home page.
//
// It shows wherever the nearest errorElement is: under "/" it fills the page
// below the nav, so it brings its own page-container. Inside a layout that
// already provides the column (SubjectLayout), pass `contained` to drop it.
function RouteError({ contained = false }: { contained?: boolean }) {
  const error = useRouteError();
  const homeLink = useHomeLink();
  const revalidator = useRevalidator();
  const { unreachable, checkAgain } = useAuth();
  const isNotFound = isRouteErrorResponse(error) && error.status === 404;
  const details = isNotFound
    ? (error.data as NotFoundDetails | undefined)
    : undefined;

  if (error instanceof ApiError) {
    const trying = revalidator.state === "loading";
    return (
      <ErrorPage
        title="Couldn't Load"
        message={error.message}
        back={homeLink}
        contained={contained}
      >
        <button
          type="button"
          // Runs the page's loaders again.
          // If the server was down when the app loaded, also asks again who
          // is logged in, so a logged-in user gets their own nav back.
          onClick={async () => {
            if (unreachable) await checkAgain();
            void revalidator.revalidate();
          }}
          aria-disabled={trying || undefined}
          className={buttonClass("primary", "self-start")}
        >
          {trying ? "Trying again…" : "Try again"}
        </button>
      </ErrorPage>
    );
  }

  // Not "Something Went Wrong", which ErrorPage already puts before it.
  const title = isNotFound ? "Not Found" : "Unexpected Error";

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
