import type { ReactNode } from "react";
import { headCell } from "../../../dashboard/components/tableStyles";
import { useListHeadingId } from "./listHeading";

interface ContentTableProps {
  // Header labels, left to right. The first column holds each row's name
  // (a <th scope="row">). A last column without a visible heading holds
  // the Edit and Delete buttons.
  columns: string[];
  // false for a table whose rows have no buttons (a student's tests).
  actions?: boolean;
  children: ReactNode;
}

// The subjects and sets tables, inside a ListPanel. Rows come from the
// page (see SubjectsPage, SubjectPage).
function ContentTable({
  columns,
  actions = true,
  children,
}: ContentTableProps) {
  // Named by the ListPanel's heading: "All Subjects" table.
  const headingId = useListHeadingId();
  return (
    <table
      aria-labelledby={headingId}
      className="w-full min-w-[640px] text-[14px] text-light-100"
    >
      <thead>
        <tr>
          {columns.map((label) => (
            <th key={label} scope="col" className={headCell}>
              {label.toUpperCase()}
            </th>
          ))}
          {actions && (
            <th scope="col" className={headCell}>
              <span className="sr-only">Actions</span>
            </th>
          )}
        </tr>
      </thead>
      <tbody className="divide-y divide-line-200">{children}</tbody>
    </table>
  );
}

export default ContentTable;
