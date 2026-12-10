import type { MouseEvent } from "react";
import { smallButton } from "./buttonStyles";

interface PaginationProps {
  page: number;
  pageCount: number;
  // Called by every button. The page it asks for is in
  // e.currentTarget.dataset.page; Previous on page 1, Next on the last
  // page, and every button while `disabled` are aria-disabled, so check
  // that first.
  onPage: (e: MouseEvent<HTMLButtonElement>) => void;
  // Names the nav for screen readers: "Test history pages".
  label: string;
  // Turns every button off, while the list they page through is being
  // replaced by a new search or sort.
  disabled?: boolean;
  className?: string;
}

// Previous, one button per page, Next. Every button says which page it
// fetches in data-page; the page is never part of the URL. Used by Test
// History and the admin content lists.
function Pagination({
  page,
  pageCount,
  onPage,
  label,
  disabled = false,
  className = "mt-4",
}: PaginationProps) {
  const pages = Array.from({ length: pageCount }, (_, i) => i + 1);

  return (
    <nav aria-label={label} className={`flex justify-end ${className}`}>
      <ul className="flex flex-wrap items-center gap-2">
        <li>
          <button
            type="button"
            data-page={page - 1}
            aria-disabled={disabled || page === 1}
            onClick={onPage}
            className={smallButton}
          >
            Previous
          </button>
        </li>
        {pages.map((n) => (
          <li key={n}>
            <button
              type="button"
              data-page={n}
              aria-current={n === page ? "page" : undefined}
              aria-disabled={disabled || undefined}
              aria-label={`Page ${n}`}
              onClick={onPage}
              className={smallButton}
            >
              {n}
            </button>
          </li>
        ))}
        <li>
          <button
            type="button"
            data-page={page + 1}
            aria-disabled={disabled || page === pageCount}
            onClick={onPage}
            className={smallButton}
          >
            Next
          </button>
        </li>
      </ul>
    </nav>
  );
}

export default Pagination;
