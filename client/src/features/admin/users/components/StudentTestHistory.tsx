import { scoreTone } from "../../../../components/ui/scoreTone";
import { cell } from "../../../dashboard/components/tableStyles";
import * as authApi from "../../../auth/mockUsersApi";
import type { StudentTest } from "../../../auth/mockUsersApi";
import type { Page } from "../../../content/types";
import { formatTakenDate, formatTakenTime } from "../../../test/formatTakenAt";
import ContentTable from "../../content/components/ContentTable";
import ListPanel from "../../content/components/ListPanel";
import { usePagedList } from "../../content/usePagedList";

interface StudentTestHistoryProps {
  studentId: string;
  // Page 1, from the loader.
  initial: Page<StudentTest>;
}

// Every test a student has finished, newest first, ten to a page. Other
// pages are fetched as the admin moves through them.
function StudentTestHistory({ studentId, initial }: StudentTestHistoryProps) {
  const list = usePagedList(initial, (page) =>
    authApi.listStudentTests(studentId, page),
  );

  return (
    <ListPanel
      title="Test History"
      noun="test"
      list={{ ...list, itemCount: list.items.length }}
      empty="There are no tests yet."
    >
      <ContentTable
        columns={["Taken", "Set", "Subject", "Score"]}
        actions={false}
      >
        {list.items.map((test) => (
          <tr key={test.id}>
            {/* The date is the row's header, as in the student's own Test
                History. */}
            <th scope="row" className={`${cell} text-left font-normal`}>
              <time dateTime={new Date(test.endedAt).toISOString()}>
                <span className="block text-[15px] text-light-0">
                  {formatTakenDate(test.endedAt)}
                </span>
                <span className="block text-[12px] text-muted-200">
                  {formatTakenTime(test.endedAt)}
                </span>
              </time>
            </th>
            <td className={cell}>{test.setName}</td>
            <td className={`${cell} text-muted-100`}>{test.subjectName}</td>
            {/* In its score band's color. 19px bold counts as large text,
                so even the darkest red is readable (see scoreTone). */}
            <td
              className={`${cell} font-display text-[19px] font-bold tabular-nums ${scoreTone(test.score).text}`}
            >
              {test.score}%
            </td>
          </tr>
        ))}
      </ContentTable>
    </ListPanel>
  );
}

export default StudentTestHistory;
