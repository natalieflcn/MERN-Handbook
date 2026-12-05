import { FiClock } from "react-icons/fi";
import FeatureIntro, { CheckList } from "./FeatureIntro";

const SCALE = [
  { value: 1, label: "I can't explain it yet", className: "text-red-0" },
  { value: 2, label: "I understand it but can't recall it reliably", className: "text-amber-0" },
  { value: 3, label: "I know it but need sharper terminology", className: "text-green-0" },
  { value: 4, label: "I can explain it like an engineer", className: "text-light-0" },
];

// A static picture of a test in progress. It is described to screen readers
// as one image, so its parts don't need their own labels.
function TestPreview() {
  return (
    <div
      role="img"
      aria-label="A test question with 18 seconds left on the timer, and the four-point self-grading scale below it."
      className="min-w-0 flex-[1_1_440px] rounded-[20px] border border-line-200 bg-surface-100 p-7"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="font-mono text-[13px] text-muted-200">React · Hooks · Question 7 of 24</span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-300 px-3 py-1.5 font-mono text-sm text-light-0">
          <FiClock className="size-[15px]" />
          0:18
        </span>
      </div>
      <div className="mt-3.5 h-1.5 rounded-full bg-line-200">
        <div className="h-1.5 w-3/5 rounded-full bg-green-100" />
      </div>
      <p className="mt-7 font-display text-2xl leading-[1.3] font-semibold text-light-0">
        When does a useEffect cleanup function run?
      </p>
      <div className="mt-7 flex flex-col gap-2">
        {SCALE.map((s) => (
          <div
            key={s.value}
            className={`flex items-center gap-3.5 rounded-[10px] px-3.5 py-3 ${
              s.value === 4 ? "border border-green-100 bg-green-deep" : "bg-surface-200"
            }`}
          >
            <span className={`w-5 font-display font-bold ${s.className}`}>{s.value}</span>
            <span className="text-[15px]">{s.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function HomePageTest() {
  return (
    <section aria-labelledby="test-heading" className="border-y border-line-100 bg-band">
      {/* wrap-reverse puts the preview on the left on wide screens and the text
          first on narrow ones. */}
      <div className="page-container flex flex-wrap-reverse items-center gap-16 py-28">
        <TestPreview />
        <div className="min-w-0 flex-[1_1_400px]">
          <FeatureIntro eyebrow="02 · Test Mode" title="Rehearse the pressure of the real thing." headingId="test-heading">
            <p className="mt-4 text-muted-100">
              Every card in a set, shuffled, one at a time, against the clock. Recall the answer,
              reveal it, then grade yourself honestly on a four-point scale. Each result is saved,
              so you can see how you improve.
            </p>
            <CheckList
              items={[
                "A 30-second timer per question, or set your own",
                "Every card shows up exactly once",
                "Your full test history, question by question",
              ]}
            />
          </FeatureIntro>
        </div>
      </div>
    </section>
  );
}

export default HomePageTest;
