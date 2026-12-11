import { useId, type MouseEvent, type ReactNode, type Ref } from "react";
import { smallButton } from "../../../../components/ui/buttonStyles";
import Pagination from "../../../../components/ui/Pagination";
import Spinner from "../../../../components/ui/Spinner";
import { plural } from "../../../dashboard/plural";
import { ListHeadingContext } from "./listHeading";

interface ListPanelProps {
  title: string;
  // "subject", "set", "card": for the count ("23 subjects").
  noun: string;
  // The page shown, from usePagedList.
  list: {
    total: number;
    page: number;
    pageCount: number;
    pageSize: number;
    itemCount: number;
    loading: boolean;
    failed: boolean;
    retry: () => void;
    onPage: (e: MouseEvent<HTMLButtonElement>) => void;
  };
  // True while a new search or sort loads: dims the rows as paging does,
  // and turns the page buttons off, since they'd fetch a page of the list
  // that's about to be replaced.
  searching?: boolean;
  // Replaces the count on the right when given (the cards' "5 of 30").
  count?: string;
  // For a list with a search box (ListToolbar): the count is read out when
  // it changes, so screen readers hear how many items a search found.
  announceCount?: boolean;
  empty: string;
  // On the heading, which can take focus: after a row is deleted its
  // buttons are gone, so focus moves here instead of being lost.
  headingRef?: Ref<HTMLHeadingElement>;
  children: ReactNode;
}

// A titled list of subjects, sets or cards, ten to a page. The rows (a
// table or a list) are the children. Page buttons appear under the panel
// once there's more than one page; the page number never goes in the URL.
function ListPanel({
  title,
  noun,
  list,
  searching = false,
  count,
  announceCount = false,
  empty,
  headingRef,
  children,
}: ListPanelProps) {
  const headingId = useId();
  const loading = list.loading || searching;
  const first = (list.page - 1) * list.pageSize + 1;
  const last = first + list.itemCount - 1;

  return (
    <section aria-labelledby={headingId}>
      <div className="mb-2 flex items-end justify-between gap-4">
        <h2
          id={headingId}
          ref={headingRef}
          tabIndex={-1}
          className="rounded font-display text-xl font-semibold text-light-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-0"
        >
          {title}
        </h2>
        <div className="text-right font-display text-[15px] text-muted-100">
          <p aria-live={announceCount ? "polite" : undefined}>
            {count ?? plural(list.total, noun)}
          </p>
          {/* Announced when the page changes. */}
          {list.pageCount > 1 && (
            <p aria-live="polite" className="text-[14px] text-muted-200">
              Showing {first} – {last}
            </p>
          )}
        </div>
      </div>

      <div className="relative">
        <div
          aria-busy={loading}
          className={`overflow-x-auto rounded-[20px] border border-line-200 bg-surface-100 scrollbar-subtle motion-safe:transition-opacity ${loading ? "opacity-60" : ""}`}
        >
          {list.total === 0 ? (
            <p className="px-6 py-12 text-center text-[15px] text-muted-100">
              {empty}
            </p>
          ) : (
            <ListHeadingContext value={headingId}>
              {children}
            </ListHeadingContext>
          )}
        </div>
        {/* Over the dimmed rows while another page (or search) loads.
            Spinner waits 400 ms before showing, so quick loads don't
            flash it. */}
        {loading && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <Spinner className="py-0" />
          </div>
        )}
      </div>

      {list.failed && (
        <div className="mt-4 flex flex-wrap items-center justify-end gap-3">
          <p role="alert" className="text-[14px] text-red-0">
            Couldn&apos;t load the list.
          </p>
          <button type="button" onClick={list.retry} className={smallButton}>
            Try again
          </button>
        </div>
      )}

      {list.pageCount > 1 && (
        <Pagination
          page={list.page}
          pageCount={list.pageCount}
          onPage={list.onPage}
          label={`${title} pages`}
          disabled={searching}
        />
      )}
    </section>
  );
}

export default ListPanel;
