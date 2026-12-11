import { useOutletContext } from "react-router";
import { useAuth } from "../../auth/useAuth";
import type { SubjectsData } from "./loaders";
import SubjectList from "../components/SubjectList";

// /study — what Study Mode is, then every subject. Nothing in the sidebar
// (SubjectLayout) is selected until a subject is picked here or there.
function StudyHome() {
  const { user } = useAuth();
  const isGuest = user === null;
  const { subjects } = useOutletContext<SubjectsData>();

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

      <SubjectList basePath="/study" subjects={subjects} />
    </>
  );
}

export default StudyHome;
