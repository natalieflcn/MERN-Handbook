import { useState } from "react";

const SAMPLE_CARDS = [
  {
    topic: "JavaScript · Closures",
    question: "What is a closure, and why would you use one?",
    answer:
      "A closure is a function that retains access to the variables from the scope where it was created. It can still reference these variables after their parent scope returns, which makes it useful for private state, factories and callbacks.",
  },
  {
    topic: "React.js · Hooks",
    question: "Why must hooks be called in the same order on every render?",
    answer:
      "React tracks a component's hooks by its call order, not by their name. Calling hooks conditionally or inside loops can shift that order between renders, causing a hook to read another hook's state or throw an error.",
  },
  {
    topic: "Node.js · Event loop",
    question: "What does the event loop do in Node.js?",
    answer:
      "The event loop is a mechanism that enables non-blocking, asynchronous operations on a single JavaScript thread. Because JavaScript executes one operation at a time, the event loop prevents long-running tasks (i.e. reading files, querying a database) from freezing your application.",
  },
];

// Every grade starts neutral. Its color shows on hover or keyboard focus, once
// grading is allowed (the enabled: variant skips disabled buttons), so the
// button looks ready to press without any grade looking pre-selected.
const GRADES = [
  {
    value: 1,
    label: "Don't Know",
    numberClass: "text-red-0",
    hoverClass:
      "enabled:hover:border-red-edge enabled:hover:bg-red-tint enabled:focus-visible:border-red-edge enabled:focus-visible:bg-red-tint",
  },
  {
    value: 2,
    label: "Shaky",
    numberClass: "text-amber-0",
    hoverClass:
      "enabled:hover:border-amber-edge enabled:hover:bg-amber-tint enabled:focus-visible:border-amber-edge enabled:focus-visible:bg-amber-tint",
  },
  {
    value: 3,
    label: "Almost",
    numberClass: "text-green-0",
    hoverClass:
      "enabled:hover:border-green-edge enabled:hover:bg-green-tint enabled:focus-visible:border-green-edge enabled:focus-visible:bg-green-tint",
  },
  {
    value: 4,
    label: "Mastered",
    numberClass: "text-light-0",
    hoverClass:
      "enabled:hover:border-green-100 enabled:hover:bg-green-deep enabled:focus-visible:border-green-100 enabled:focus-visible:bg-green-deep",
  },
];

// A small working demo of a study card: reveal the answer, then grade it to
// move to the next sample card. As in Study Mode, grading is only possible
// after the answer is shown.
function HeroFlashcard() {
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const card = SAMPLE_CARDS[index];

  function grade() {
    setIndex((i) => (i + 1) % SAMPLE_CARDS.length);
    setRevealed(false);
  }

  // The whole card stack floats gently to invite interaction, and holds still
  // only while the pointer is over it, so it's not a moving target while
  // someone is clicking. Focus inside the card doesn't pause it.
  //
  // The Reveal button shows a green ring while the card is hovered or the
  // answer is showing. It deliberately ignores mouse focus: after a click the
  // button keeps focus, and the ring would otherwise stay on. Keyboard focus
  // (focus-visible) still shows it.
  return (
    <div className="group relative motion-safe:animate-float hover:[animation-play-state:paused]">
      <div
        aria-hidden="true"
        className="absolute inset-[27px_-15px_-16px_24px] rotate-3 rounded-[20px] border border-line-200 bg-surface-100"
      />
      <div className="relative rounded-[20px] border border-line-200 bg-surface-200 p-7 shadow-[0_30px_60px_rgba(0,0,0,0.45)]">
        <div className="flex items-center justify-between font-mono text-[13px] text-muted-200">
          <span>{card.topic}</span>
          <span>
            Card {index + 1} of {SAMPLE_CARDS.length}
          </span>
        </div>

        <div aria-live="polite" className="mt-7 min-h-47">
          <p className="mb-2 font-mono text-xs tracking-[0.12em] text-green-0">
            {revealed ? "ANSWER" : "QUESTION"}
          </p>
          {revealed ? (
            <p className="text-light-200">{card.answer}</p>
          ) : (
            <p className="font-display text-[26px] leading-[1.3] font-semibold text-light-0">
              {card.question}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => setRevealed((r) => !r)}
          className={`mt-6 min-h-12 w-full cursor-pointer rounded-[10px] border border-line-300 bg-surface-300 text-[15px] font-semibold text-light-100 hover:bg-dark-100 outline-2 outline-offset-2 focus-visible:outline-green-0 group-hover:outline-green-0 motion-safe:transition-colors duration-300 ease-in-out ${
            revealed ? "outline-green-0" : "outline-transparent"
          }`}
        >
          {revealed ? "Show Question" : "Reveal Answer"}
        </button>

        <p className="mt-5 mb-2.5 text-[13px] text-muted-200">
          {revealed
            ? "How well did you know it?"
            : "Reveal the answer, then grade yourself."}
        </p>
        <div className="grid grid-cols-4 gap-2">
          {GRADES.map((g) => (
            <button
              key={g.value}
              type="button"
              disabled={!revealed}
              onClick={grade}
              aria-label={`Grade ${g.value}: ${g.label}`}
              className={`p-1.5 min-h-14 cursor-pointer rounded-[10px] border border-line-300 bg-surface-300 text-[13px] font-semibold text-light-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-0 enabled:hover:-translate-y-0.5 enabled:focus-visible:-translate-y-1 disabled:cursor-not-allowed disabled:opacity-40 motion-safe:transition ${g.hoverClass}`}
            >
              <span
                className={`block font-display text-lg font-bold ${g.numberClass}`}
              >
                {g.value}
              </span>
              {g.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default HeroFlashcard;
