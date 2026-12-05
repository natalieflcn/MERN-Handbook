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

const GRADES = [
  {
    value: 1,
    label: "Don't know",
    className: "border-red-edge bg-red-tint text-red-0",
  },
  {
    value: 2,
    label: "Shaky",
    className: "border-amber-edge bg-amber-tint text-amber-0",
  },
  {
    value: 3,
    label: "Almost",
    className: "border-green-edge bg-green-tint text-green-0",
  },
  {
    value: 4,
    label: "Mastered",
    className: "border-green-100 bg-green-deep text-light-0",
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

  return (
    <div className="relative">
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
          className="mt-6 min-h-12 w-full cursor-pointer rounded-[10px] border border-line-300 bg-surface-300 text-[15px] font-semibold text-light-100 hover:bg-dark-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-0 motion-safe:transition-colors"
        >
          {revealed ? "Show question" : "Reveal answer"}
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
              className={`min-h-14 cursor-pointer rounded-[10px] border text-[13px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-0 disabled:cursor-not-allowed disabled:opacity-40 motion-safe:transition-opacity ${g.className}`}
            >
              <span className="block font-display text-lg font-bold">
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
