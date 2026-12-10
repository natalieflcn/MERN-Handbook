import { useRef } from "react";
import { Link, useLoaderData, useNavigate, useRevalidator } from "react-router";
import { FiPlus } from "react-icons/fi";
import ButtonLink from "../../../../components/ui/ButtonLink";
import { cell, textLink } from "../../../dashboard/components/tableStyles";
import * as contentApi from "../../../content/contentApi";
import {
  DEFAULT_SET_OPTIONS,
  MAX_CARDS_PER_SET,
  type Page,
  type SetSummary,
} from "../../../content/types";
import type { SubjectData } from "../loaders";
import { setDeleteDetails, subjectDeleteDetails } from "../deleteDetails";
import { paths } from "../paths";
import { usePagedList } from "../usePagedList";
import { useNotice } from "../useNotice";
import AdminPageHeader from "../components/AdminPageHeader";
import ContentTable from "../components/ContentTable";
import DeleteAction from "../components/DeleteAction";
import ListPanel from "../components/ListPanel";
import RowActions from "../components/RowActions";
import ListToolbar from "../components/ListToolbar";
import { SET_SORTS } from "../sortOptions";
import StatusBadge from "../components/StatusBadge";

// /admin/content/:subjectSlug: one subject and its sets, ten to a page.
// The toolbar over the sets searches them by name and sorts them by name
// or number of cards (A–Z to start); both reset when the page is left.
// "Add set" and "Edit Subject" sit by the title; each set row has Edit and
// Delete; a "Delete this subject" button sits at the bottom right.
function SubjectPage() {
  const { subject, sets } = useLoaderData<SubjectData>();
  const navigate = useNavigate();
  const revalidator = useRevalidator();
  const [notice, setNotice] = useNotice();

  return (
    <div className="page-container flex flex-col gap-8 py-10">
      <AdminPageHeader
        title={subject.name}
        back={{ to: paths.subjects, label: "Back to Subjects" }}
        notice={notice}
        action={
          <>
            <ButtonLink to={paths.newSet(subject.slug)}>
              <FiPlus aria-hidden="true" />
              Add set
            </ButtonLink>
            <ButtonLink
              to={paths.editSubject(subject.slug)}
              variant="secondary"
            >
              Edit subject
            </ButtonLink>
          </>
        }
      >
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge status={subject.status} />
          <p className="text-[15px] text-muted-100">{subject.description}</p>
        </div>
      </AdminPageHeader>

      {/* Keyed by subject, so moving to another subject starts its sets
          from the loader's page 1. */}
      <SetsList
        key={subject.id}
        subjectId={subject.id}
        subjectSlug={subject.slug}
        initial={sets}
        onSetDeleted={(title) => {
          setNotice(`Deleted ${title}.`);
          // Runs the loader again, so the subject's counts (in the Delete
          // Subject dialog) leave out the deleted set.
          void revalidator.revalidate();
        }}
      />

      {/* Delete this subject, at the bottom right. */}
      <div className="flex justify-end">
        <DeleteAction
          kind="subject"
          name={subject.name}
          details={subjectDeleteDetails(subject)}
          trigger="page"
          onDelete={() => contentApi.deleteSubject(subject.id)}
          onDeleted={() =>
            navigate(paths.subjects, {
              state: { notice: `Deleted ${subject.name}.` },
            })
          }
        />
      </div>
    </div>
  );
}

function SetsList({
  subjectId,
  subjectSlug,
  initial,
  onSetDeleted,
}: {
  subjectId: string;
  subjectSlug: string;
  initial: Page<SetSummary>;
  onSetDeleted: (title: string) => void;
}) {
  const list = usePagedList(
    initial,
    (page, options) => contentApi.listSets(subjectId, page, options),
    DEFAULT_SET_OPTIONS,
  );
  const headingRef = useRef<HTMLHeadingElement>(null);

  return (
    <div className="flex flex-col gap-6">
      <ListToolbar
        searchLabel="Search sets"
        onSearch={(query) => void list.update({ query })}
        sortOptions={SET_SORTS}
        sort={list.options.sort}
        direction={list.options.direction}
        onSort={({ sort, direction }) => void list.update({ sort, direction })}
      />
      <ListPanel
        title="Sets"
        noun="set"
        list={{ ...list, itemCount: list.items.length }}
        announceCount
        empty={
          list.shownOptions.query
            ? `No sets match “${list.shownOptions.query}”.`
            : "No sets yet. Add one to start writing cards."
        }
        headingRef={headingRef}
      >
        <ContentTable columns={["Set", "Status", "Cards"]}>
          {list.items.map((set) => (
            <tr key={set.id}>
              <th scope="row" className={`${cell} text-left font-semibold`}>
                <Link
                  to={paths.set(subjectSlug, set.slug)}
                  className={textLink}
                >
                  {set.title}
                </Link>
                <span className="mt-0.5 block text-[13px] font-normal text-muted-200">
                  {set.description}
                </span>
              </th>
              <td className={cell}>
                <StatusBadge status={set.status} />
              </td>
              <td className={`${cell} whitespace-nowrap tabular-nums`}>
                {set.cardCount}
                <span className="text-muted-200"> / {MAX_CARDS_PER_SET}</span>
              </td>
              <td className={cell}>
                <RowActions
                  kind="set"
                  name={set.title}
                  browseTo={paths.set(subjectSlug, set.slug)}
                  editTo={paths.editSet(subjectSlug, set.slug)}
                  deleteDetails={setDeleteDetails(set)}
                  onDelete={() => contentApi.deleteSet(subjectId, set.id)}
                  onDeleted={async () => {
                    await list.reload();
                    onSetDeleted(set.title);
                    headingRef.current?.focus();
                  }}
                />
              </td>
            </tr>
          ))}
        </ContentTable>
      </ListPanel>
    </div>
  );
}

export default SubjectPage;
