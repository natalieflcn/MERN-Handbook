import type { ReactNode } from "react";
import { Link } from "react-router";
import { FiArrowLeft } from "react-icons/fi";
import PageTitle from "./PageTitle";

interface ErrorPageProps {
  title: string;
  message: string;
  // The link above the title: the most useful way out.
  back: { to: string; label: string };
  // True inside a layout that already provides the page column.
  contained?: boolean;
  // Under the message, e.g. a "Try again" button.
  children?: ReactNode;
}

// What every error page looks like: a link back, a heading and a message.
// Used by RouteError, NotFoundPage and UnauthorizedPage.
function ErrorPage({
  title,
  message,
  back,
  contained = false,
  children,
}: ErrorPageProps) {
  return (
    <div
      className={`flex flex-col gap-5 ${contained ? "" : "page-container py-10"}`}
    >
      <PageTitle name={title} />

      <Link
        to={back.to}
        className="inline-flex items-center gap-2 rounded text-[14px] text-muted-100 hover:text-green-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-0"
      >
        <FiArrowLeft aria-hidden="true" />
        {back.label}
      </Link>

      <div>
        {/* "Something Went Wrong! Couldn't Load." The tab keeps the short
            title. */}
        <h1 className="font-display text-3xl font-semibold text-light-0">
          Something Went Wrong! {title}.
        </h1>
        <p className="mt-2 text-muted-100">{message}</p>
      </div>

      {children}
    </div>
  );
}

export default ErrorPage;
