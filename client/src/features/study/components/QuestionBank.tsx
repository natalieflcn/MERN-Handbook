import { useId } from "react";
import ButtonLink from "../../../components/ui/ButtonLink";
import type { Flashcard } from "../types";

// How many cards a guest sees on a set's overview. A sign-up nudge, not
// access control: guests can still see every card by studying the set. With
// a backend, the API sends guests only these cards.
export const GUEST_PREVIEW_COUNT = 3;

interface QuestionBankProps {
  cards: Flashcard[];
  isGuest: boolean;
}

// Every question and answer in a set, one card per row: question on the
// left, answer on the right (stacked on phones). Guests get the first few,
// blurred, under a sign-up prompt.
function QuestionBank({ cards, isGuest }: QuestionBankProps) {
  const headingId = useId();

  return (
    // For guests on large screens, this stretches to fill the rest of the
    // page (flex-1), and the preview inside it clips the cards, so nothing
    // scrolls. Students' sections are just as tall as their cards.
    <section
      aria-labelledby={headingId}
      className={`mt-6 flex flex-col ${isGuest ? "lg:min-h-0 lg:flex-1" : ""}`}
    >
      {/* No visible heading (the cards speak for themselves), but screen
          reader users still get one to jump to. */}
      <h2 id={headingId} className="sr-only">
        Questions
      </h2>

      {isGuest ? (
        <GuestPreview cards={cards.slice(0, GUEST_PREVIEW_COUNT)} />
      ) : (
        <CardList cards={cards} />
      )}
    </section>
  );
}

function CardList({
  cards,
  className = "",
}: {
  cards: Flashcard[];
  className?: string;
}) {
  return (
    <ol className={`flex flex-col gap-4 ${className}`}>
      {cards.map((card, i) => (
        <li
          key={card.id}
          className="grid gap-4 rounded-2xl border border-line-200 bg-surface-100 p-5 sm:grid-cols-2 sm:gap-8 sm:p-6"
        >
          <div>
            {/* Green, like the QUESTION label on a study card. */}
            <p className="font-mono text-[12px] tracking-[0.12em] text-green-0">
              QUESTION {i + 1}
            </p>
            <p className="mt-2 font-semibold text-light-0">{card.question}</p>
          </div>
          {/* Phones: a line above the answer. From sm up: a line between
              the two columns instead. */}
          <div className="border-t border-line-200 pt-4 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-8">
            <p className="font-mono text-[12px] tracking-[0.12em] text-green-0">
              ANSWER
            </p>
            <p className="mt-2 text-[15px] text-muted-100">{card.answer}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

// The blurred cards are `inert`: screen readers skip them and nothing in
// them can be focused or selected, so the prompt is all anyone can reach.
//
// overflow-hidden clips the cards to this box, so the rest of them can't be
// scrolled into view, and the prompt is centered in the box itself.
// Large screens: the box fills the space under the header (flex-1). flex-1
// grows from a 0% basis, which only works because SetOverview gives guests
// a fixed height (h-full); with just a min-height, the box would grow to fit
// every card. min-h-80 keeps it tall enough for the whole prompt: on a very
// short screen it stops shrinking there and the page scrolls a little
// instead of cutting the prompt off.
// Smaller screens, where the window scrolls: a fixed-height box.
function GuestPreview({ cards }: { cards: Flashcard[] }) {
  return (
    <div className="relative h-[28rem] overflow-hidden lg:h-auto lg:min-h-80 lg:flex-1">
      <div inert className="blur-xs m-1 select-none">
        <CardList cards={cards} />
      </div>

      <div className="absolute inset-0 grid place-items-center p-4">
        <div className="relative max-w-md overflow-hidden rounded-[20px] border border-green-edge bg-green-tint p-6 text-center shadow-2xl shadow-dark-200 sm:p-8">
          {/* The same shimmer as the session summary's sign-up panel: a
              soft band of light that sweeps across now and then, clipped by
              overflow-hidden, and only there when motion is allowed. */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 hidden w-1/4 bg-linear-to-r from-transparent via-light-0/10 to-transparent motion-safe:block motion-safe:animate-shimmer"
          />
          {/* relative keeps the content painted above the shimmer. */}
          <div className="relative">
            <p className="font-display text-lg font-semibold text-light-0">
              Sign up or log in to review questions
            </p>
            <p className="mt-2 text-[15px] text-light-200">
              Create a free account to see every question and answer in this
              set, take timed tests, and keep your progress between sessions.
            </p>
            <div className="flex gap-3 justify-center">
              <ButtonLink to="/signup" className="mt-5">
                Create an account
              </ButtonLink>
              <ButtonLink to="/login" className="mt-5" variant="secondary">
                Login
              </ButtonLink>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default QuestionBank;
