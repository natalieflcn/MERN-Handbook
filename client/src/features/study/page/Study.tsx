import { useState } from "react";
import { useLocation } from "react-router";
import { useAuth } from "../../../auth/useAuth";
import { SUBJECTS, countCards } from "../data/mockStudyData";
import SetCard from "../components/SetCard";
import SubjectSidebar from "../components/SubjectSidebar";

// What a session page can pass back when linking here, so "Back to
// JavaScript sets" reopens the right subject without putting it in the URL.
export interface StudyLocationState {
  subjectId?: string;
}

// /study — pick a subject in the sidebar, then a set to study. The chosen
// subject is kept in state rather than the URL, like the Resources page.
function Study() {
  const { user } = useAuth();
  const isGuest = user === null;

  const location = useLocation();
  const requested = (location.state as StudyLocationState | null)?.subjectId;
  const [subjectId, setSubjectId] = useState(
    SUBJECTS.some((s) => s.id === requested) ? requested! : SUBJECTS[0].id,
  );
  const subject = SUBJECTS.find((s) => s.id === subjectId) ?? SUBJECTS[0];
  const total = countCards(subject);

  return (
    // data-fit-screen (see index.css): on large screens this page fills the
    // space between nav bar and footer. The sidebar and the content column
    // each scroll on their own; the window doesn't move.
    <div
      data-fit-screen
      className="page-container grid gap-10 py-8 lg:min-h-0 lg:flex-1 lg:grid-cols-[260px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)]"
    >
      <SubjectSidebar
        subjects={SUBJECTS}
        selectedId={subject.id}
        onSelect={setSubjectId}
      />

      {/* pr-4 keeps the set cards clear of the scrollbar. */}
      <div className="min-w-0 scrollbar-subtle lg:overflow-y-auto lg:overscroll-contain lg:pr-4">
        <header className="max-w-[640px]">
          <h1 className="font-display text-[40px] leading-[1.1] font-semibold tracking-[-0.02em] text-light-0">
            Study
          </h1>
          <p className="mt-4 text-muted-100">
            Pick a set and grade yourself on each card. The cards you struggle
            with come back sooner, and the ones you master leave the deck.
          </p>
          {isGuest && (
            <p className="mt-3 text-[14px] text-muted-200">
              Studying as a guest: your session resets when you leave the page.
            </p>
          )}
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
              {subject.sets.length} {subject.sets.length === 1 ? "set" : "sets"}{" "}
              · {total} questions
            </p>
          </div>
          <p className="mt-2 text-muted-100">{subject.description}</p>

          <ul className="mt-6 flex flex-col gap-4">
            {subject.sets.map((set) => (
              <SetCard key={set.id} set={set} isGuest={isGuest} />
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

export default Study;
