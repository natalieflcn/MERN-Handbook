import { useId, type ReactNode } from "react";
import InfoTooltip from "../../../components/ui/InfoTooltip";
import { formatTakenDate, formatTakenTime } from "../../test/formatTakenAt";
import { cell, headCell } from "./tableStyles";

// One of the dashboard's tables: a title with an ⓘ, a count on the right,
// and a panel of fixed height that scrolls inside. The height never
// changes with the number of rows, so the page below doesn't jump, and a
// panel with no rows shows `empty` in the same space. The header row stays
// put while the rows scroll (headCell is sticky). On narrow screens the
// table scrolls sideways too, instead of squeezing its columns.
//
// `children` are the table's rows; `columns` its header cells; `empty`
// what to say when `isEmpty`.
function DashboardPanel({
  title,
  info,
  count,
  columns,
  empty,
  isEmpty,
  children,
}: {
  title: string;
  info: string;
  count: string;
  columns: ReactNode;
  empty: string;
  isEmpty: boolean;
  children: ReactNode;
}) {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId}>
      <div className="mb-2 flex items-end justify-between gap-4">
        <div className="flex items-center gap-1">
          <h2
            id={headingId}
            className="font-display text-xl font-semibold text-light-0"
          >
            {title}
          </h2>
          <InfoTooltip label={`About ${title}`} text={info} />
        </div>
        <p className="font-display text-[15px] text-muted-100">{count}</p>
      </div>

      <div className="h-[300px] overflow-auto rounded-[20px] border border-line-200 bg-surface-100 scrollbar-subtle">
        {!isEmpty ? (
          <table className="w-full min-w-[760px] text-[14px] text-light-100">
            <thead>
              <tr>{columns}</tr>
            </thead>
            <tbody className="divide-y divide-line-200">{children}</tbody>
          </table>
        ) : (
          <p className="grid h-full place-items-center px-6 text-center text-[15px] text-muted-100">
            {empty}
          </p>
        )}
      </div>
    </section>
  );
}

// Header cells from their labels, for a panel's `columns`. An empty label
// is a column without a visible heading (the buttons), named for screen
// readers instead.
export function Columns({ labels }: { labels: string[] }) {
  return labels.map((label) => (
    <th key={label || "actions"} scope="col" className={headCell}>
      {label ? label.toUpperCase() : <span className="sr-only">Actions</span>}
    </th>
  ));
}

// "Never" for a time that hasn't happened; otherwise the date with the
// time muted underneath, like the test setup page's Test History.
export function WhenCell({ ms }: { ms: number | null }) {
  return (
    <td className={`${cell} whitespace-nowrap`}>
      {ms === null ? (
        <span className="text-muted-200">Never</span>
      ) : (
        <>
          {formatTakenDate(ms)}
          <span className="block text-[13px] text-muted-200">
            {formatTakenTime(ms)}
          </span>
        </>
      )}
    </td>
  );
}

export default DashboardPanel;
