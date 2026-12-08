import { useLoaderData } from "react-router";
import { useAuth } from "../../auth/useAuth";
import { countCards } from "../data/mockStudyData";
import type { SubjectData } from "./loaders";
import SetCard from "../components/SetCard";

// /study and /study/:subjectId — pick a subject in the sidebar (SubjectLayout),
// then a set to study. The loader has already checked the subject exists
// (plain /study gets the first one).
function Study() {
  const { user } = useAuth();
  const isGuest = user === null;

  const { subject } = useLoaderData<SubjectData>();
  const total = countCards(subject);

  return (
    <>
      <header className="max-w-[640px]">
        <h1 className="font-display text-[40px] leading-[1.1] font-semibold tracking-[-0.02em] text-light-0">
          Study
        </h1>
        {/* Students' cards start from their latest test on the set, so
            they get their own description; guests' cards always start
            even. */}
        <p className="mt-4 text-muted-100">
          {isGuest
            ? "Pick a set and grade yourself on each card. The cards you struggle with come back sooner, and the ones you master leave the deck."
            : "Pick a set and grade yourself on each card. Your latest test on that set sets the pace: cards you struggled with come back sooner, and cards you aced arrive later. Master a card and it leaves the deck."}
        </p>
        <p className="mt-3 text-[14px] text-muted-200">
          {isGuest
            ? "Studying as a guest: your session resets when you leave the page."
            : "Haven't tested a set yet? Every card starts at the same pace."}
        </p>
      </header>

      <section aria-labelledby="subject-heading" className="mt-8">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h2
            id="subject-heading"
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
          {subject.sets.map((set) => (
            <SetCard key={set.id} subjectId={subject.id} set={set} />
          ))}
        </ul>
      </section>
    </>
  );
}

export default Study;
