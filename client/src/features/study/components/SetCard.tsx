import { Link } from "react-router";
import { FiLock } from "react-icons/fi";
import ButtonLink from "../../../components/ui/ButtonLink";
import type { FlashcardSet } from "../types";

interface SetCardProps {
  set: FlashcardSet;
  isGuest: boolean;
}

// One set in the catalog: what it covers and how to start. Guests see a
// locked Browse link that leads to sign-up, since browsing a set's full
// question list is for registered users.
function SetCard({ set, isGuest }: SetCardProps) {
  const count = set.cards.length;

  return (
    <li className="flex flex-col gap-5 rounded-2xl border border-line-200 bg-surface-100 p-6 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h3 className="font-display text-xl font-semibold text-light-0">
          {set.title}
        </h3>
        <p className="mt-1 text-[15px] text-muted-100">{set.description}</p>
        <p className="mt-2 font-mono text-[13px] text-muted-200">
          {count} {count === 1 ? "question" : "questions"}
        </p>
      </div>

      <div className="flex flex-none flex-wrap items-center gap-3">
        {isGuest && (
          <Link
            to="/signup"
            className="inline-flex min-h-12 items-center gap-2 rounded-[10px] px-3 text-[14px] text-muted-100 hover:text-green-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-0"
          >
            <FiLock aria-hidden="true" />
            Sign up to browse
          </Link>
        )}
        <ButtonLink
          to={`/study/${set.id}`}
          aria-label={`Study ${set.title}`}
        >
          Study
        </ButtonLink>
      </div>
    </li>
  );
}

export default SetCard;
