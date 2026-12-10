import { useListQuery } from "../../../hooks/useListQuery";
import { SUBJECT_LIST_SORTS, searchSubjects } from "../listQuery";
import type { Subject } from "../types";
import ListSection from "./ListSection";
import SubjectCard from "./SubjectCard";

interface SubjectListProps {
  // Which section the cards link to: "/study" or "/test".
  basePath: string;
  subjects: Subject[];
}

// Every subject, under the intro on /study and /test. The toolbar searches
// them by name and sorts them (A–Z to start); both are kept in the URL, so
// Back from a subject returns to the same list.
function SubjectList({ basePath, subjects }: SubjectListProps) {
  const [list, update] = useListQuery(SUBJECT_LIST_SORTS);
  const shown = searchSubjects(subjects, list);

  return (
    <ListSection
      title="Subjects"
      noun="subject"
      searchLabel="Search subjects"
      sortOptions={SUBJECT_LIST_SORTS}
      list={list}
      onChange={update}
      count={shown.length}
    >
      <ul className="mt-6 flex flex-col gap-4">
        {shown.map((subject) => (
          <SubjectCard key={subject.id} basePath={basePath} subject={subject} />
        ))}
      </ul>
    </ListSection>
  );
}

export default SubjectList;
