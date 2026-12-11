import { Link } from "react-router";
import ButtonLink from "../../../components/ui/ButtonLink";
import type { FlashcardSet } from "../types";

interface SetCardProps {
  subjectSlug: string;
  set: FlashcardSet;
}

// One set in the catalog: what it covers and how to start. Browse opens the
// set's overview (its question list; guests see a short preview there);
// Study goes straight into a session.
function SetCard({ subjectSlug, set }: SetCardProps) {
  const count = set.cardCount;

  return (
    <li className="flex flex-col gap-5 rounded-2xl border border-line-200 bg-surface-100 p-6 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        {/* The title also opens the set's overview, like Browse. */}
        <h3 className="font-display text-xl font-semibold text-light-0">
          <Link
            to={`/study/${subjectSlug}/${set.slug}`}
            className="rounded hover:text-green-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-0 motion-safe:transition-colors"
          >
            {set.name}
          </Link>
        </h3>
        <p className="mt-1 text-[15px] text-muted-100">{set.description}</p>
        <p className="mt-2 font-mono text-[13px] text-muted-200">
          {count} {count === 1 ? "question" : "questions"}
        </p>
      </div>

      <div className="flex flex-none flex-wrap items-center gap-3">
        <Link
          to={`/study/${subjectSlug}/${set.slug}`}
          aria-label={`Browse ${set.name}`}
          className="inline-flex min-h-12 items-center rounded-[10px] px-3 text-[14px] text-muted-100 hover:text-green-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-0"
        >
          Browse
        </Link>
        <ButtonLink
          to={`/study/${subjectSlug}/${set.slug}/session`}
          aria-label={`Study ${set.name}`}
        >
          Study
        </ButtonLink>
      </div>
    </li>
  );
}

export default SetCard;
