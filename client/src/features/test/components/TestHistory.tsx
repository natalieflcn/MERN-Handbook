import {
  useId,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import { FiArrowDown, FiArrowUp, FiClock } from "react-icons/fi";
import { buttonClass } from "../../../components/ui/buttonStyles";
import { scoreTone } from "../../../components/ui/scoreTone";
import { GRADE_OPTIONS } from "../../study/grades";
import { formatDuration } from "../../study/formatDuration";
import type { TestResponseRecord } from "../data/testHistory";
import { fetchAttemptPage, fetchAttemptResponses } from "../data/attemptsApi";
import Spinner from "../../../components/ui/Spinner";
import type { Attempt, AttemptPage } from "../trackRecord";
import ScoringInfo from "./ScoringInfo";
import {
  formatTakenDate,
  formatTakenTime,
  takenAtParts,
} from "../formatTakenAt";

const cell = "px-4 py-3";
const headCell = `${cell} text-left font-mono text-[12px] font-normal tracking-[0.08em] text-muted-200`;

// A compact secondary button, for the table rows and the page buttons. Its
// own classes rather than buttonClass("secondary"), whose size and padding
// can't be overridden (see buttonStyles.ts). aria-disabled rather than
// disabled, so a focused Next button that hits the last page keeps focus.
const smallButton =
  "inline-flex min-h-9 min-w-9 cursor-pointer items-center justify-center whitespace-nowrap rounded-[10px] border border-line-300 px-3 text-[13px] font-semibold text-light-100 hover:border-muted-200 hover:bg-surface-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-0 aria-disabled:cursor-default aria-disabled:opacity-40 aria-disabled:hover:border-line-300 aria-disabled:hover:bg-transparent aria-[current=page]:border-green-100 aria-[current=page]:bg-green-tint aria-[current=page]:text-green-0 motion-safe:transition-colors";

// /test/:subjectId/:setId — every attempt at this set, newest first, ten to
// a page, below the form and the track record. Each row can open that
// attempt's grades. On phones the table scrolls sideways inside its panel
// instead of squeezing its columns.
//
// The loader supplies page 1. Other pages are fetched when their button is
// pressed: each button carries its page number in data-page, and the page
// isn't in the URL. Coming back from a test remounts this (a new URL), so
// it starts again from the loader's page 1, which holds the new attempt.
function TestHistory({
  setId,
  history,
  className = "",
}: {
  setId: string;
  history: AttemptPage;
  className?: string;
}) {
  const headingId = useId();
  const [shown, setShown] = useState(history);
  const [loading, setLoading] = useState(false);
  // Counts requests, so a slow answer to an earlier click can't replace
  // the page from a later one.
  const latestRequest = useRef(0);

  async function goToPage(e: MouseEvent<HTMLButtonElement>) {
    if (e.currentTarget.getAttribute("aria-disabled") === "true") return;
    const page = Number(e.currentTarget.dataset.page);
    const request = ++latestRequest.current;
    setLoading(true);
    const next = await fetchAttemptPage(setId, page);
    if (request !== latestRequest.current) return;
    setShown(next);
    setLoading(false);
  }

  const { attempts, total, page, pageCount, pageSize } = shown;
  const first = (page - 1) * pageSize + 1;
  const last = first + attempts.length - 1;

  return (
    <section
      aria-labelledby={headingId}
      className={`rounded-[20px] border border-line-200 bg-surface-100 p-5 sm:p-6 ${className}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
        {/* The title with an ⓘ beside it, explaining the scores below. */}
        <div className="flex items-center gap-1">
          <h2
            id={headingId}
            className="font-display text-xl font-semibold text-light-0"
          >
            Test History
          </h2>
          <ScoringInfo />
        </div>
        {total > 0 && (
          <div className="text-right font-display text-[15px] text-muted-100">
            <p className="font-semibold">
              {total} Total {total === 1 ? "Attempt" : "Attempts"}
            </p>
            {/* Announced when the page changes. */}
            <p aria-live="polite" className="text-[14px] text-muted-200">
              Showing {first} – {last}
            </p>
          </div>
        )}
      </div>

      {total === 0 ? (
        <p className="mt-2 text-[15px] text-muted-100">
          Every attempt at this set will be listed here, newest first.
        </p>
      ) : (
        <>
          <div
            aria-busy={loading}
            className={`mt-4 overflow-x-auto scrollbar-subtle motion-safe:transition-opacity ${loading ? "opacity-60" : ""}`}
          >
            <table className="w-full min-w-[560px] text-[14px]">
              <thead className="border-b border-line-200">
                <tr>
                  <th scope="col" className={headCell}>
                    DATE
                  </th>
                  <th scope="col" className={headCell}>
                    SCORE
                  </th>
                  <th scope="col" className={headCell}>
                    CHANGE
                  </th>
                  <th scope="col" className={headCell}>
                    EXPIRED
                  </th>
                  <th scope="col" className={headCell}>
                    TIME
                  </th>
                  <th scope="col" className={headCell}>
                    <span className="sr-only">Results</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {attempts.map((a) => (
                  <AttemptRow key={a.id} attempt={a} />
                ))}
              </tbody>
            </table>
          </div>

          {pageCount > 1 && (
            <Pagination
              page={page}
              pageCount={pageCount}
              onPage={goToPage}
              label="Test history pages"
            />
          )}
        </>
      )}
    </section>
  );
}

// Previous, one button per page, Next. Every button says which page it
// fetches in data-page.
function Pagination({
  page,
  pageCount,
  onPage,
  label,
}: {
  page: number;
  pageCount: number;
  onPage: (e: MouseEvent<HTMLButtonElement>) => void;
  label: string;
}) {
  const pages = Array.from({ length: pageCount }, (_, i) => i + 1);

  return (
    <nav aria-label={label} className="mt-4 flex justify-end">
      <ul className="flex flex-wrap items-center gap-2">
        <li>
          <button
            type="button"
            data-page={page - 1}
            aria-disabled={page === 1}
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
            aria-disabled={page === pageCount}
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

function AttemptRow({ attempt: a }: { attempt: Attempt }) {
  const date = formatTakenDate(a.endedAt);
  const time = formatTakenTime(a.endedAt);

  return (
    <tr className="border-b border-line-200 last:border-b-0">
      {/* The date is the row's header, so a screen reader moving down a
          column hears which attempt each value belongs to. */}
      <th scope="row" className={`${cell} text-left font-normal`}>
        <time dateTime={new Date(a.endedAt).toISOString()}>
          <span className="block text-[15px] text-light-0">{date}</span>
          <span className="block text-[12px] text-muted-200">{time}</span>
        </time>
      </th>
      {/* In its score band's color, like the donuts. 19px bold counts as
          large text, so even the darkest red is readable (see scoreTone). */}
      <td
        className={`${cell} font-display text-[19px] font-bold ${scoreTone(a.score).text}`}
      >
        {a.score}%
      </td>
      <td className={cell}>
        <Change change={a.change} />
      </td>
      <td
        className={`${cell} ${a.expired > 0 ? "text-red-50" : "text-muted-200"}`}
      >
        {a.expired} of {a.total}
      </td>
      <td className={`${cell} font-mono text-light-200`}>
        {formatDuration(a.clockMs)}
      </td>
      <td className={`${cell} text-right`}>
        <AttemptResults attempt={a} label={`${date}, ${time}`} />
      </td>
    </tr>
  );
}

// "+20" in green or "−8" in red, with an arrow so the direction isn't color
// alone; screen readers hear "up 20 points". The first attempt has nothing
// to compare with.
function Change({ change }: { change: number | null }) {
  if (change === null) return <span className="text-muted-200">First</span>;
  if (change === 0) return <span className="text-muted-200">Same</span>;

  const up = change > 0;
  const Arrow = up ? FiArrowUp : FiArrowDown;
  const n = Math.abs(change);
  return (
    <span
      className={`inline-flex items-center gap-1 font-semibold ${up ? "text-green-0" : "text-red-0"}`}
    >
      <Arrow aria-hidden="true" />
      <span aria-hidden="true">
        {up ? "+" : "−"}
        {n}
      </span>
      <span className="sr-only">
        {up ? "up" : "down"} {n} {n === 1 ? "point" : "points"}
      </span>
    </span>
  );
}

// A group in the dialog: its keyword, what it means, the badge each of its
// questions wears, and the questions.
interface Group {
  key: string;
  title: string;
  description: string;
  // Text color for the keyword.
  textClass: string;
  // Border, tint and text color, for the badges.
  chipClass: string;
  badge: ReactNode;
  // Read before the keyword, e.g. "Grade 1".
  srPrefix?: string;
  questions: TestResponseRecord[];
}

const EXPIRED_CHIP = "border-red-edge bg-red-tint text-red-0";

// Worst first: expired, then grades 1 to 4. An expired question is stored
// as a 1, so grade 1 only holds the ones actually answered. Empty groups
// are left out.
function groupResponses(responses: readonly TestResponseRecord[]): Group[] {
  const expired: Group = {
    key: "expired",
    title: "Expired",
    description: "Time ran out before the answer was revealed",
    textClass: "text-red-0",
    chipClass: EXPIRED_CHIP,
    badge: <FiClock className="size-3.5" />,
    questions: responses.filter((r) => r.expired),
  };
  const graded = GRADE_OPTIONS.map((g): Group => ({
    key: String(g.value),
    title: g.label,
    description: g.description,
    textClass: g.numberClass,
    chipClass: g.chipClass,
    badge: g.value,
    srPrefix: `Grade ${g.value}`,
    questions: responses.filter((r) => !r.expired && r.grade === g.value),
  }));
  return [expired, ...graded].filter((g) => g.questions.length > 0);
}

const questions = (n: number) => `${n} ${n === 1 ? "question" : "questions"}`;

// The View Results button and its dialog: the attempt's questions, grouped
// by how they went, without answers (this is an overview of what to work
// on, not a review). A native <dialog>, like ScoringInfo: showModal() traps
// focus, Esc closes it, focus returns to the button, and a backdrop click
// closes it. `label` names the attempt for screen readers.
//
// A closed dialog is empty: its contents render only while it's open, so
// ten rows don't keep ten question lists in the page. The questions are
// fetched the first time it opens (a spinner shows while they load) and
// kept, so opening it again is instant.
function AttemptResults({
  attempt: a,
  label,
}: {
  attempt: Attempt;
  label: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const [responses, setResponses] = useState<
    readonly TestResponseRecord[] | null
  >(null);
  // Set on the first open, so a second click while loading doesn't fetch
  // again.
  const requested = useRef(false);

  async function openResults() {
    dialogRef.current?.showModal();
    setOpen(true);
    if (requested.current) return;
    requested.current = true;
    setResponses(await fetchAttemptResponses(a.id));
  }

  return (
    <>
      <button type="button" onClick={openResults} className={smallButton}>
        View Results
        <span className="sr-only"> from {label}</span>
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-xl rounded-[20px] border border-line-200 bg-surface-100 text-left text-light-200 backdrop:bg-dark-200/75"
      >
        {open && (
          <ResultsContent
            attempt={a}
            responses={responses}
            titleId={titleId}
            onClose={() => dialogRef.current?.close()}
          />
        )}
      </dialog>
    </>
  );
}

// Inside an open results dialog. The title and summary come from the row,
// so they show at once; the groups wait for `responses` (null while
// loading).
function ResultsContent({
  attempt: a,
  responses,
  titleId,
  onClose,
}: {
  attempt: Attempt;
  responses: readonly TestResponseRecord[] | null;
  titleId: string;
  onClose: () => void;
}) {
  const when = takenAtParts(a.endedAt);

  return (
    <div className="p-6 sm:p-7">
      <h2
        id={titleId}
        className="font-display text-xl font-semibold text-light-0"
      >
        Results from {when.month} {when.day}
        <sup>{when.suffix}</sup>, {when.year} at {when.time}
      </h2>
      <p className="mt-1 text-[14px] text-muted-100">
        {a.score}% · {questions(a.total)} · {formatDuration(a.clockMs)} on the
        clock
      </p>

      {/* A thin line between groups (divide-y), none above the first or
              below the last. */}
      {responses === null ? (
        <Spinner className="py-10" />
      ) : (
        <div className="mt-6 flex flex-col divide-y divide-line-200">
          {groupResponses(responses).map((g) => (
            <section
              key={g.key}
              aria-labelledby={`${titleId}-${g.key}`}
              className="py-5 first:pt-0 last:pb-0"
            >
              {/* Keyword and meaning on the left, count on the right. */}
              <div className="flex items-end justify-between gap-4">
                <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                  <h3 id={`${titleId}-${g.key}`}>
                    {g.srPrefix && (
                      <span className="sr-only">{g.srPrefix}, </span>
                    )}
                    <span className={`text-[15px] font-bold ${g.textClass}`}>
                      {g.title}
                    </span>
                  </h3>
                  <p className="text-[13px] text-light-200">{g.description}</p>
                </div>
                <p className="flex-none text-[13px] text-muted-100">
                  {questions(g.questions.length)}
                </p>
              </div>

              <ul className="mt-2.5 flex flex-col gap-2">
                {g.questions.map((r) => (
                  <li
                    key={r.cardId}
                    className="flex items-center gap-3 rounded-xl bg-surface-200 px-3 py-2.5 text-[15px] text-light-0"
                  >
                    {/* The group's heading already says the grade. */}
                    <span
                      aria-hidden="true"
                      className={`grid size-7 flex-none place-items-center rounded-md border text-[13px] font-bold ${g.chipClass}`}
                    >
                      {g.badge}
                    </span>
                    {r.question}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      <div className="mt-6 flex justify-end">
        <button
          type="button"
          onClick={onClose}
          className={buttonClass("secondary")}
        >
          Close
        </button>
      </div>
    </div>
  );
}

export default TestHistory;
