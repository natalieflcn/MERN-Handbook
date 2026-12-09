import { scoreTone } from "../../../../components/ui/scoreTone";
import { cell } from "../../../dashboard/components/tableStyles";
import * as authApi from "../../../auth/authApi";
import type { StudentSummary } from "../../../auth/authApi";
import type { Page } from "../../../content/types";
import ContentTable from "../../content/components/ContentTable";
import ListPanel from "../../content/components/ListPanel";
import { usePagedList } from "../../content/usePagedList";
import type { UsersQuery } from "../listParams";
import { EmailCell, JoinedCell, NameCell, ViewProfileCell } from "./userCells";

interface StudentsTableProps {
  // Page 1, from the loader.
  initial: Page<StudentSummary>;
  options: Extract<UsersQuery, { role: "students" }>;
  // While a new search or sort loads: dims the table and shows a spinner,
  // as paging does.
  searching: boolean;
}

// The Students list. Its other pages are fetched with the same search
// and sort. UsersPage gives it a key that changes with them, so a new
// search starts again from the loader's page 1.
function StudentsTable({ initial, options, searching }: StudentsTableProps) {
  const list = usePagedList(initial, (page) =>
    authApi.listStudents({ ...options, page }),
  );

  return (
    <ListPanel
      title="All Students"
      noun="student"
      list={{
        ...list,
        itemCount: list.items.length,
        loading: list.loading || searching,
      }}
      empty={
        options.query.trim()
          ? `There are no students named “${options.query.trim()}”.`
          : "There are no students yet."
      }
    >
      <ContentTable columns={["Name", "Email", "Average Score", "Joined"]}>
        {list.items.map((student) => (
          <tr key={student.id}>
            <NameCell user={student} />
            <EmailCell user={student} />
            {student.averageScore === null ? (
              <td className={`${cell} text-muted-200`}>
                <span aria-hidden="true">—</span>
                <span className="sr-only">No tests yet</span>
              </td>
            ) : (
              // In its score band's color. 19px bold counts as large
              // text, so even the darkest red is readable (see scoreTone).
              <td
                className={`${cell} font-display text-[19px] font-bold tabular-nums ${scoreTone(student.averageScore).text}`}
              >
                {student.averageScore}%
              </td>
            )}
            <JoinedCell user={student} />
            <ViewProfileCell user={student} />
          </tr>
        ))}
      </ContentTable>
    </ListPanel>
  );
}

export default StudentsTable;
