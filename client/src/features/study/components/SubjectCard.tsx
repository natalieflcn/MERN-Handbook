import { Link } from "react-router";
import ButtonLink from "../../../components/ui/ButtonLink";
import { countCards } from "../data/mockStudyData";
import type { Subject } from "../types";

interface SubjectCardProps {
  // Which section the links go to: "/study" or "/test".
  basePath: string;
  subject: Subject;
}

// One subject on the /study and /test index pages, styled like SetCard. The
// name and View Sets both open the subject's page in that section.
function SubjectCard({ basePath, subject }: SubjectCardProps) {
  const to = `${basePath}/${subject.id}`;
  const sets = subject.sets.length;
  const questions = countCards(subject);

  return (
    <li className="flex flex-col gap-5 rounded-2xl border border-line-200 bg-surface-100 p-6 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h3 className="font-display text-xl font-semibold text-light-0">
          <Link
            to={to}
            className="rounded hover:text-green-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-0 motion-safe:transition-colors"
          >
            {subject.name}
          </Link>
        </h3>
        <p className="mt-1 text-[15px] text-muted-100">{subject.description}</p>
        <p className="mt-2 font-mono text-[13px] text-muted-200">
          {sets} {sets === 1 ? "set" : "sets"} · {questions}{" "}
          {questions === 1 ? "question" : "questions"}
        </p>
      </div>

      <ButtonLink
        to={to}
        aria-label={`View ${subject.name} sets`}
        className="flex-none"
      >
        Browse
      </ButtonLink>
    </li>
  );
}

export default SubjectCard;
