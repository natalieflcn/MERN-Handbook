import { useId } from "react";
import { Link, useLoaderData } from "react-router";
import ButtonLink from "../../../components/ui/ButtonLink";
import { countCards } from "../../study/data/mockStudyData";
import type { SubjectData } from "../../study/page/loaders";

// /test and /test/:subjectId — pick a subject in the sidebar (SubjectLayout),
// then a set to test yourself on. The loader has already checked the
// subject exists (plain /test gets the first one).
function TestPicker() {
  const { subject } = useLoaderData<SubjectData>();
  const total = countCards(subject);
  const headingId = useId();

  return (
    <>
      <header className="max-w-[640px]">
        <h1 className="font-display text-[40px] leading-[1.1] font-semibold tracking-[-0.02em] text-light-0">
          Test
        </h1>
        <p className="mt-4 text-muted-100">
          Every card in a set, shuffled, one at a time, against the clock.
          Reveal the answer, grade yourself honestly, and your results are saved
          to track your progress.
        </p>
      </header>

      <section aria-labelledby={headingId} className="mt-8">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h2
            id={headingId}
            className="font-display text-3xl font-semibold text-light-0"
          >
            {subject.name}
          </h2>
          <p className="font-mono text-[13px] text-muted-200">
            {subject.sets.length} {subject.sets.length === 1 ? "set" : "sets"} ·{" "}
            {total} questions
          </p>
        </div>
        <p className="mt-2 text-muted-100">{subject.description}</p>

        <ul className="mt-6 flex flex-col gap-4">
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
      </section>
    </>
  );
}

export default TestPicker;
