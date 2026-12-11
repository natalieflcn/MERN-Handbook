import { Link, useLoaderData } from "react-router";
import { FiArrowLeft } from "react-icons/fi";
import { useAuth } from "../../auth/useAuth";
import ButtonLink from "../../../components/ui/ButtonLink";
import type { SetOverviewData } from "./loaders";
import QuestionBank from "../components/QuestionBank";

// /study/:subjectSlug/:setSlug — one set before studying it: what it covers, how
// many questions, a button into the session, and its question bank. Shown
// inside SubjectLayout, so the sidebar stays and highlights this set. The
// loader has already checked the set exists in that subject.
function SetOverview() {
  const { user } = useAuth();
  const isGuest = user === null;
  const { subject, set, cards } = useLoaderData<SetOverviewData>();
  // Not cards.length: guests only get the first few.
  const count = set.cardCount;

  return (
    // Guests, on large screens: exactly the column's height (h-full), so
    // the preview below fills the space under the header and its prompt
    // sits in the middle of that space. Nothing extends past the screen, so
    // there is nothing to scroll, unless the screen is too short for the
    // preview's minimum height. Students: as tall as their cards, and the
    // column scrolls as usual.
    <div className={`flex flex-col ${isGuest ? "lg:h-full" : ""}`}>
      <header>
        <Link
          to={`/study/${subject.slug}`}
          className="inline-flex items-center gap-2 rounded text-[14px] text-muted-100 hover:text-green-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-0"
        >
          <FiArrowLeft aria-hidden="true" />
          Back to {subject.name}
        </Link>
        {/* Title on the left, Start Studying on the right. When there's no
            room side by side, the button wraps under the title. */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
          <h1 className="font-display text-[40px] leading-[1.1] font-semibold tracking-[-0.02em] text-light-0">
            {set.name}
          </h1>
          <ButtonLink
            to={`/study/${subject.slug}/${set.slug}/session`}
            className="flex-none"
          >
            Start studying
          </ButtonLink>
        </div>
        <p className="mt-4 max-w-[640px] text-muted-100">{set.description}</p>
        <p className="mt-3 font-mono text-[13px] text-muted-200">
          {count} {count === 1 ? "question" : "questions"}
        </p>
      </header>

      <QuestionBank cards={cards} isGuest={isGuest} />
    </div>
  );
}

export default SetOverview;
