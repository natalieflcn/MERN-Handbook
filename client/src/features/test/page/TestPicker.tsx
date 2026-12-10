import { Link, useLoaderData } from "react-router";
import ButtonLink from "../../../components/ui/ButtonLink";
import type { SubjectData } from "../../study/page/loaders";
import SubjectHeader from "../../study/components/SubjectHeader";

// /test/:subjectId — one subject's sets, to pick one to test yourself on.
// The sidebar (SubjectLayout) highlights this subject. The loader has
// already checked the subject exists.
function TestPicker() {
  const { subject } = useLoaderData<SubjectData>();

  return (
    <>
      <SubjectHeader basePath="/test" subject={subject} />

      <ul className="mt-8 flex flex-col gap-4">
        {subject.sets.map((set) => {
          const setup = `/test/${subject.id}/${set.id}`;
          const count = set.cards.length;
          return (
            <li
              key={set.id}
              className="flex flex-col gap-5 rounded-2xl border border-line-200 bg-surface-100 p-6 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <h3 className="font-display text-xl font-semibold text-light-0">
                  <Link
                    to={setup}
                    className="rounded hover:text-green-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-0 motion-safe:transition-colors"
                  >
                    {set.title}
                  </Link>
                </h3>
                <p className="mt-1 text-[15px] text-muted-100">
                  {set.description}
                </p>
                <p className="mt-2 font-mono text-[13px] text-muted-200">
                  {count} {count === 1 ? "question" : "questions"}
                </p>
              </div>
              <ButtonLink
                to={setup}
                aria-label={`Test ${set.title}`}
                className="flex-none"
              >
                Test
              </ButtonLink>
            </li>
          );
        })}
      </ul>
    </>
  );
}

export default TestPicker;
