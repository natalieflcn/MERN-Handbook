import { Link } from "react-router";
import { FiArrowLeft } from "react-icons/fi";
import { countCards } from "../data/mockStudyData";
import type { Subject } from "../types";

interface SubjectHeaderProps {
  // Which section's subject list the back link returns to.
  basePath: "/study" | "/test";
  subject: Subject;
}

// The top of a subject's page in Study and Test: a link back to all
// subjects, then the subject's name, description and size.
function SubjectHeader({ basePath, subject }: SubjectHeaderProps) {
  const sets = subject.sets.length;
  const questionCount = countCards(subject);

  return (
    <header>
      <Link
        to={basePath}
        className="inline-flex items-center gap-2 rounded text-[14px] text-muted-100 hover:text-green-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-0"
      >
        <FiArrowLeft aria-hidden="true" />
        All Subjects
      </Link>
      <h1 className="mt-2 font-display text-[40px] leading-[1.1] font-semibold tracking-[-0.02em] text-light-0">
        {subject.name}
      </h1>
      <p className="mt-4 max-w-[640px] text-muted-100">{subject.description}</p>
      <p className="mt-3 font-mono text-[13px] text-muted-200">
        {sets} {sets === 1 ? "set" : "sets"} · {questionCount}{" "}
        {questionCount === 1 ? "question" : "questions"}
      </p>
    </header>
  );
}

export default SubjectHeader;
