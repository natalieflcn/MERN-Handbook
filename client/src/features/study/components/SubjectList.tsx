import { useId } from "react";
import type { Subject } from "../types";
import SubjectCard from "./SubjectCard";

interface SubjectListProps {
  // Which section the cards link to: "/study" or "/test".
  basePath: string;
  subjects: Subject[];
}

// Every subject, under the intro on /study and /test.
function SubjectList({ basePath, subjects }: SubjectListProps) {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="mt-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2
          id={headingId}
          className="font-display text-3xl font-semibold text-light-0"
        >
          Subjects
        </h2>
        <p className="font-mono text-[13px] text-muted-200">
          {subjects.length} {subjects.length === 1 ? "subject" : "subjects"}
        </p>
      </div>

      <ul className="mt-6 flex flex-col gap-4">
        {subjects.map((subject) => (
          <SubjectCard key={subject.id} basePath={basePath} subject={subject} />
        ))}
      </ul>
    </section>
  );
}

export default SubjectList;
