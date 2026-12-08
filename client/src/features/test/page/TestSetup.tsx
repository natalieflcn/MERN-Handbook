import { useId, useRef, useState, type FormEvent } from "react";
import { Link, useLoaderData, useNavigate } from "react-router";
import { FiArrowLeft, FiCheck } from "react-icons/fi";
import { buttonClass } from "../../../components/ui/buttonStyles";
import type { SetData } from "../../study/page/loaders";
import {
  DEFAULT_TIMER_SECONDS,
  MAX_TIMER_SECONDS,
  MIN_TIMER_SECONDS,
  TIMER_PRESETS,
  isValidTimerSeconds,
} from "../testSession";

type TimerChoice = (typeof TIMER_PRESETS)[number] | "custom";

const RULES = [
  "Every card in the set, shuffled, each shown once",
  "The timer pauses as soon as you reveal the answer",
  "If time runs out first, the question is graded 1",
  "Your results are saved to track your progress",
];

// One radio option, styled as a pill. The real radio input is visually
// hidden but still focusable; the label shows its checked and focused
// states (has-checked, has-focus-visible).
const pill =
  "inline-flex min-h-11 cursor-pointer items-center rounded-[10px] border border-line-300 bg-surface-200 px-4 font-mono text-[15px] text-light-100 hover:border-muted-200 has-checked:border-green-100 has-checked:bg-green-tint has-checked:text-green-0 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-green-0 motion-safe:transition-colors";

// /test/:subjectId/:setId — what the test covers, the rules, and the time
// per question. Begin starts the test at .../session?timer=N; the timer is
// in the URL so a refresh keeps it. Shown inside SubjectLayout.
function TestSetup() {
  const { subject, set } = useLoaderData<SetData>();
  const navigate = useNavigate();
  const count = set.cards.length;

  const [choice, setChoice] = useState<TimerChoice>(DEFAULT_TIMER_SECONDS);
  const [custom, setCustom] = useState("");
  const [error, setError] = useState<string | null>(null);
  const customRef = useRef<HTMLInputElement>(null);
  const legendId = useId();
  const errorId = useId();

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const seconds = choice === "custom" ? Number(custom) : choice;
    if (!isValidTimerSeconds(seconds)) {
      setError(
        `Enter a whole number of seconds from ${MIN_TIMER_SECONDS} to ${MAX_TIMER_SECONDS}.`,
      );
      customRef.current?.focus();
      return;
    }
    navigate(`/test/${subject.id}/${set.id}/session?timer=${seconds}`);
  }

  return (
    <>
      <header>
        <Link
          to={`/test/${subject.id}`}
          className="inline-flex items-center gap-2 rounded text-[14px] text-muted-100 hover:text-green-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-0"
        >
          <FiArrowLeft aria-hidden="true" />
          Back to {subject.name}
        </Link>
        <h1 className="mt-2 font-display text-[40px] leading-[1.1] font-semibold tracking-[-0.02em] text-light-0">
          {set.title}
        </h1>
        <p className="mt-4 max-w-[640px] text-muted-100">{set.description}</p>
        <p className="mt-3 font-mono text-[13px] text-muted-200">
          {count} {count === 1 ? "question" : "questions"}
        </p>
      </header>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-8 max-w-[640px] rounded-[20px] border border-line-200 bg-surface-100 p-6 sm:p-8"
      >
        <ul className="flex flex-col gap-2.5">
          {RULES.map((rule) => (
            <li key={rule} className="flex gap-3 text-[15px] text-light-200">
              <FiCheck
                aria-hidden="true"
                className="mt-1 flex-none text-green-0"
              />
              {rule}
            </li>
          ))}
        </ul>

        <fieldset aria-labelledby={legendId} className="mt-8">
          {/* A <legend> can't be laid out freely, so a heading-styled <p>
              names the group through aria-labelledby instead. */}
          <p
            id={legendId}
            className="font-display text-lg font-semibold text-light-0"
          >
            Time per question
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {TIMER_PRESETS.map((seconds) => (
              <label key={seconds} className={pill}>
                <input
                  type="radio"
                  name="timer"
                  value={seconds}
                  checked={choice === seconds}
                  onChange={() => {
                    setChoice(seconds);
                    setError(null);
                  }}
                  className="sr-only"
                />
                {seconds}s
              </label>
            ))}
            <label className={pill}>
              <input
                type="radio"
                name="timer"
                value="custom"
                checked={choice === "custom"}
                onChange={() => setChoice("custom")}
                className="sr-only"
              />
              Custom
            </label>
            {/* Typing a duration selects Custom, so there's nothing extra to
                click. */}
            <span className="inline-flex items-center gap-2">
              <input
                ref={customRef}
                type="number"
                inputMode="numeric"
                min={MIN_TIMER_SECONDS}
                max={MAX_TIMER_SECONDS}
                step={1}
                value={custom}
                onChange={(e) => {
                  setCustom(e.target.value);
                  setChoice("custom");
                  setError(null);
                }}
                aria-label="Custom seconds per question"
                aria-invalid={error !== null}
                aria-describedby={error ? errorId : undefined}
                placeholder="45"
                className="min-h-11 w-24 rounded-[10px] border border-line-300 bg-surface-200 px-3 font-mono text-[15px] text-light-0 placeholder:text-muted-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-0 aria-invalid:border-red-edge"
              />
              <span className="font-mono text-[15px] text-muted-200">s</span>
            </span>
          </div>
          {error && (
            <p id={errorId} className="mt-3 text-[14px] text-red-0">
              {error}
            </p>
          )}
        </fieldset>

        <button type="submit" className={buttonClass("primary", "mt-8")}>
          Begin Test
        </button>
      </form>
    </>
  );
}

export default TestSetup;
