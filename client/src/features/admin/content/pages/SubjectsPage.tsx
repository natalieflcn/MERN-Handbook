import { useRef } from "react";
import { Link, useLoaderData, useLocation, useNavigation } from "react-router";
import { FiPlus } from "react-icons/fi";
import ButtonLink from "../../../../components/ui/ButtonLink";
import ListToolbar from "../../../../components/ui/ListToolbar";
import { useListQuery } from "../../../../hooks/useListQuery";
import { cell, textLink } from "../../../dashboard/components/tableStyles";
import * as contentApi from "../../../content/contentApi";
import type {
  Page,
  SubjectListOptions,
  SubjectSummary,
} from "../../../content/types";
import type { SubjectsData } from "../loaders";
import { subjectDeleteDetails } from "../deleteDetails";
import { paths } from "../paths";
import { usePagedList } from "../usePagedList";
import { useNotice } from "../useNotice";
import AdminPageHeader from "../components/AdminPageHeader";
import ContentTable from "../components/ContentTable";
import ListPanel from "../components/ListPanel";
import RowActions from "../components/RowActions";
import StatusBadge from "../components/StatusBadge";
import { SUBJECT_SORTS } from "../sortOptions";

// /admin/content: every subject, ten to a page, with its status and size.
// The toolbar searches them by name and sorts them by name or number of
// sets (A–Z to start). Both live in the URL, so Back from a subject returns
// to the same list: changing one updates the URL, the loader fetches page 1
// again, and the table starts over from it.
// A subject's name opens its page; Edit opens its edit page; Delete
// deletes it with everything in it, after a confirmation.
function SubjectsPage() {
  const { subjects, options } = useLoaderData<SubjectsData>();
  const [list, update] = useListQuery(SUBJECT_SORTS);
  const location = useLocation();
  const navigation = useNavigation();
  const [notice, setNotice] = useNotice();

  // True while the loader fetches a new search or sort (the URL changes
  // but the page stays the same).
  const searching =
    navigation.state === "loading" &&
    navigation.location.pathname === location.pathname;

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
          query={list.query}
          onSearch={(query) => update({ query })}
          sortOptions={SUBJECT_SORTS}
          sort={list.sort}
          direction={list.direction}
          onSort={({ sort, direction }) => update({ sort, direction })}
        />
        {/* A new key for each search or sort, so the table drops the
            page it was on and starts from the loader's page 1. */}
        <SubjectsTable
          key={location.search}
          initial={subjects}
          options={options}
          searching={searching}
          onDeleted={(name) => setNotice(`Deleted ${name}.`)}
        />
      </div>
    </div>
  );
}

interface SubjectsTableProps {
  // Page 1, from the loader.
  initial: Page<SubjectSummary>;
  // The search and sort it answers; other pages are fetched with them.
  options: SubjectListOptions;
  // While a new search or sort loads: dims the table and shows a spinner,
  // as paging does.
  searching: boolean;
  onDeleted: (name: string) => void;
}

// The subjects table, a page at a time.
function SubjectsTable({
  initial,
  options,
  searching,
  onDeleted,
}: SubjectsTableProps) {
  const list = usePagedList(initial, (page) =>
    contentApi.listSubjects(page, options),
  );
  const headingRef = useRef<HTMLHeadingElement>(null);

  return (
    <ListPanel
      title="All Subjects"
      noun="subject"
      list={{
        ...list,
        itemCount: list.items.length,
        loading: list.loading || searching,
      }}
      announceCount
      empty={
        options.query
          ? `No subjects match “${options.query}”.`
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
                  onDeleted(subject.name);
                  headingRef.current?.focus();
                }}
              />
            </td>
          </tr>
        ))}
      </ContentTable>
    </ListPanel>
  );
}

export default SubjectsPage;
