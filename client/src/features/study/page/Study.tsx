import { useLoaderData } from "react-router";
import { useListQuery } from "../../../hooks/useListQuery";
import { SET_LIST_SORTS, searchSets } from "../listQuery";
import type { SubjectData } from "./loaders";
import ListSection from "../components/ListSection";
import SetCard from "../components/SetCard";
import SubjectHeader from "../components/SubjectHeader";

// /study/:subjectSlug — one subject's sets, to pick one to study. The sidebar
// (SubjectLayout) highlights this subject. The loader has already checked
// the subject exists. The sets can be searched and sorted (A–Z to start);
// both are kept in the URL, so Back from a set returns to the same list.
function Study() {
  const { subject } = useLoaderData<SubjectData>();
  const [list, update] = useListQuery(SET_LIST_SORTS);
  const sets = searchSets(subject.sets, list);

  return (
    <>
      <SubjectHeader basePath="/study" subject={subject} />

      <ListSection
        title="Sets"
        showCount={false}
        noun="set"
        searchLabel="Search sets"
        sortOptions={SET_LIST_SORTS}
        list={list}
        onChange={update}
        count={sets.length}
      >
        <ul className="mt-6 flex flex-col gap-4">
          {sets.map((set) => (
            <SetCard key={set.id} subjectSlug={subject.slug} set={set} />
          ))}
        </ul>
      </ListSection>
    </>
  );
}

export default Study;
