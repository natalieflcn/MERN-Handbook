import { useState } from "react";
import { FiClock } from "react-icons/fi";
import { useLoopingCountdown } from "../hooks/useLoopingCountdown";
import CheckList from "./CheckList";
import FeatureIntro from "./FeatureIntro";

const TIMER_SECONDS = 30;

// className colors the number. hoverClass and selectedClass are written out
// in full (not built from pieces) so Tailwind can find them in the source.
const SCALE = [
  {
    value: 1,
    label: "I don't understand this",
    className: "text-red-0",
    hoverClass: "enabled:hover:border-red-edge enabled:hover:bg-red-tint",
    selectedClass: "border-red-edge bg-red-tint",
  },
  {
    value: 2,
    label: "I understand this but can't recall it reliably",
    className: "text-amber-0",
    hoverClass: "enabled:hover:border-amber-edge enabled:hover:bg-amber-tint",
    selectedClass: "border-amber-edge bg-amber-tint",
  },
  {
    value: 3,
    label: "I know this but need sharper terminology",
    className: "text-green-0",
    hoverClass: "enabled:hover:border-green-edge enabled:hover:bg-green-tint",
    selectedClass: "border-green-edge bg-green-tint",
  },
  {
    value: 4,
    label: "I can explain this exactly like an engineer",
    className: "text-light-0",
    hoverClass: "enabled:hover:border-green-100 enabled:hover:bg-green-deep",
    selectedClass: "border-green-100 bg-green-deep",
  },
];

function formatTime(seconds: number) {
  return `0:${String(seconds).padStart(2, "0")}`;
}

// A live demo of a test question. The timer counts down from 30 and loops
// until a grade is picked; picking one locks that grade in and stops the
// timer for good.
function TestPreview() {
  const [selected, setSelected] = useState<number | null>(null);
  const secondsLeft = useLoopingCountdown(TIMER_SECONDS, selected === null);
  const percentLeft = (secondsLeft / TIMER_SECONDS) * 100;

  let grade = "";

  switch (selected) {
    case 1:
      grade = "We'll keep drilling this until it looks familiar.";
      break;

    case 2:
      grade = "Let's keep practicing until you recall the answer every time.";
      break;

    case 3:
      grade =
        "You got it, you just need to practice articulating it. One more try.";
      break;

    case 4:
      grade = "You've mastered this concept. Well done!";
      break;
  }

  return (
    <div className="min-w-0 flex-[1_1_440px] rounded-[20px] border border-line-200 bg-surface-100 p-7">
      <div className="flex items-center justify-between gap-3">
        <span className="font-mono text-[13px] text-muted-200">
          React · Hooks · Question 7 of 24
        </span>
        {/* Not a live region: announcing every second would drown out
            everything else for screen reader users. */}
        <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-300 px-3 py-1.5 font-mono text-sm text-light-0 tabular-nums">
          <FiClock aria-hidden="true" className="size-[15px]" />
          <span className="sr-only">Time left: </span>
          {formatTime(secondsLeft)}
        </span>
      </div>
      <div aria-hidden="true" className="mt-3.5 h-1.5 rounded-full bg-line-200">
        {/* The bar slides smoothly between seconds, but jumps straight back
            to full when the countdown restarts. */}
        <div
          className={`h-1.5 rounded-full bg-green-100 ${
            secondsLeft < TIMER_SECONDS
              ? "motion-safe:transition-[width] motion-safe:duration-1000 motion-safe:ease-linear"
              : ""
          }`}
          style={{ width: `${percentLeft}%` }}
        />
      </div>
      <p className="mt-7 font-display text-2xl leading-[1.3] font-semibold text-light-0">
        When does a useEffect cleanup function run?
      </p>
      <div className="mt-7 flex flex-col gap-2">
        {SCALE.map((s) => {
          const isSelected = selected === s.value;
          return (
            <button
              key={s.value}
              type="button"
              aria-pressed={isSelected}
              disabled={selected !== null && !isSelected}
              onClick={() => setSelected(s.value)}
              className={`flex items-center gap-3.5 rounded-[10px] border px-3.5 py-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-0 motion-safe:transition ${
                isSelected
                  ? `${s.selectedClass} cursor-default`
                  : `cursor-pointer border-transparent bg-surface-200 enabled:hover:translate-x-1 disabled:cursor-not-allowed disabled:opacity-40 ${s.hoverClass}`
              }`}
            >
              <span className={`w-5 font-display font-bold ${s.className}`}>
                {s.value}
              </span>
              <span className="text-[15px]">{s.label}</span>
            </button>
          );
        })}
      </div>
      <p aria-live="polite" className="mt-4 text-[13px] text-muted-200">
        {selected === null
          ? "Answer the question and grade yourself before time runs out."
          : `Graded ${selected}. ${grade}`}
      </p>
    </div>
  );
}

function HomePageTest() {
  return (
    <section
      aria-labelledby="test-heading"
      className="border-y border-line-100 bg-band"
    >
      {/* wrap-reverse puts the preview on the left on wide screens and the text
          first on narrow ones. */}
      <div className="page-container flex flex-wrap-reverse items-center gap-15 py-28">
        <TestPreview />
        <div className="min-w-0 flex-[1_1_400px]">
          <FeatureIntro
            eyebrow="02 · Test Mode"
            title="Simulate the pressure of the real thing."
            headingId="test-heading"
          >
            <p className="mt-4 text-muted-100">
              Every card in a set, shuffled, one at a time, against the clock.
            </p>
            <p className="mt-4 text-muted-100">
              Recall the answer, reveal the solution, then grade yourself
              honestly on a four-point scale. All results are saved, so you can
              track your performance.
            </p>
            <CheckList
              items={[
                "A 30-second timer per question, or set your own",
                "Every card shows up exactly once",
                "Record how confident you are with each concept",
              ]}
            />
          </FeatureIntro>
        </div>
      </div>
    </section>
  );
}

export default HomePageTest;
