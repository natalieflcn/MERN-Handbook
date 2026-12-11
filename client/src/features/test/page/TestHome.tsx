import { useOutletContext } from "react-router";
import { FiCheck } from "react-icons/fi";
import type { SubjectsData } from "../../study/page/loaders";
import SubjectList from "../../study/components/SubjectList";

// How a test works. Shown once here, before a subject is picked, rather than
// on every set's setup page.
const RULES = [
  "The timer pauses as soon as you reveal the answer, so reading it doesn't cost you time",
  "If the timer runs out before you reveal the answer, the question expires and scores 0%",
  "Your grades calculate your test score, which is saved to your track record",
];

// /test — what Test Mode is and its rules, then every subject. Nothing in
// the sidebar (SubjectLayout) is selected until a subject is picked here or
// there.
function TestHome() {
  const { subjects } = useOutletContext<SubjectsData>();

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

        <ul className="mt-5 flex flex-col gap-2.5">
          {RULES.map((rule) => (
            <li key={rule} className="flex gap-3 text-[14px] text-light-200">
              <FiCheck
                aria-hidden="true"
                className="mt-1 flex-none text-green-0"
              />
              {rule}
            </li>
          ))}
        </ul>
      </header>

      <SubjectList basePath="/test" subjects={subjects} />
    </>
  );
}

export default TestHome;
