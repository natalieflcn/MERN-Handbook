import { useLoaderData } from "react-router";
import type { SubjectData } from "./loaders";
import SetCard from "../components/SetCard";
import SubjectHeader from "../components/SubjectHeader";

// /study/:subjectId — one subject's sets, to pick one to study. The sidebar
// (SubjectLayout) highlights this subject. The loader has already checked
// the subject exists.
function Study() {
  const { subject } = useLoaderData<SubjectData>();

  return (
    <>
      <SubjectHeader basePath="/study" subject={subject} />

      <ul className="mt-8 flex flex-col gap-4">
        {subject.sets.map((set) => (
          <SetCard key={set.id} subjectId={subject.id} set={set} />
        ))}
      </ul>
    </>
  );
}

export default Study;
