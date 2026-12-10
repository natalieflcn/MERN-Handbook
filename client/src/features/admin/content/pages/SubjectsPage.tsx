import { useRef } from "react";
import { Link, useLoaderData } from "react-router";
import { FiPlus } from "react-icons/fi";
import ButtonLink from "../../../../components/ui/ButtonLink";
import { cell, textLink } from "../../../dashboard/components/tableStyles";
import * as contentApi from "../../../content/contentApi";
import { DEFAULT_SUBJECT_OPTIONS } from "../../../content/types";
import type { SubjectsData } from "../loaders";
import { subjectDeleteDetails } from "../deleteDetails";
import { paths } from "../paths";
import { usePagedList } from "../usePagedList";
import { useNotice } from "../useNotice";
import AdminPageHeader from "../components/AdminPageHeader";
import ContentTable from "../components/ContentTable";
import ListPanel from "../components/ListPanel";
import ListToolbar from "../components/ListToolbar";
import RowActions from "../components/RowActions";
import StatusBadge from "../components/StatusBadge";
import { SUBJECT_SORTS } from "../sortOptions";

// /admin/content: every subject, ten to a page, with its status and size.
// The toolbar searches them by name and sorts them by name or number of
// sets (A–Z to start); both reset when the page is left.
// A subject's name opens its page; Edit opens its edit page; Delete
// deletes it with everything in it, after a confirmation.
function SubjectsPage() {
  const { subjects } = useLoaderData<SubjectsData>();
  const list = usePagedList(
    subjects,
    contentApi.listSubjects,
    DEFAULT_SUBJECT_OPTIONS,
  );
  const [notice, setNotice] = useNotice();
  const headingRef = useRef<HTMLHeadingElement>(null);

  return (
    <div className="page-container flex flex-col gap-8 py-10">
      <AdminPageHeader
        title="Subjects"
        notice={notice}
        action={
          <ButtonLink to={paths.newSubject}>
            <FiPlus aria-hidden="true" />
            New subject
          </ButtonLink>
        }
      >
        <p className="text-[15px] text-muted-100">
          Subjects hold flashcard sets. Open a subject to manage its sets.
        </p>
      </AdminPageHeader>

      <div className="flex flex-col gap-6">
        <ListToolbar
          searchLabel="Search subjects"
          onSearch={(query) => void list.update({ query })}
          sortOptions={SUBJECT_SORTS}
          sort={list.options.sort}
          direction={list.options.direction}
          onSort={({ sort, direction }) =>
            void list.update({ sort, direction })
          }
        />
        <ListPanel
          title="All Subjects"
          noun="subject"
          list={{ ...list, itemCount: list.items.length }}
          announceCount
          empty={
            list.shownOptions.query
              ? `No subjects match “${list.shownOptions.query}”.`
              : "No subjects yet. Create one to start adding sets."
          }
          headingRef={headingRef}
        >
          <ContentTable columns={["Subject", "Status", "Sets", "Cards"]}>
            {list.items.map((subject) => (
              <tr key={subject.id}>
                <th scope="row" className={`${cell} text-left font-semibold`}>
                  <Link to={paths.subject(subject.slug)} className={textLink}>
                    {subject.name}
                  </Link>
                </th>
                <td className={cell}>
                  <StatusBadge status={subject.status} />
                </td>
                <td className={`${cell} tabular-nums`}>{subject.setCount}</td>
                <td className={`${cell} tabular-nums`}>{subject.cardCount}</td>
                <td className={cell}>
                  <RowActions
                    kind="subject"
                    name={subject.name}
                    browseTo={paths.subject(subject.slug)}
                    editTo={paths.editSubject(subject.slug)}
                    deleteDetails={subjectDeleteDetails(subject)}
                    onDelete={() => contentApi.deleteSubject(subject.id)}
                    onDeleted={async () => {
                      await list.reload();
                      setNotice(`Deleted ${subject.name}.`);
                      headingRef.current?.focus();
                    }}
                  />
                </td>
              </tr>
            ))}
          </ContentTable>
        </ListPanel>
      </div>
    </div>
  );
}

export default SubjectsPage;
