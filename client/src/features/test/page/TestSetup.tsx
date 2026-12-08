import { useId, useRef, useState, type FormEvent } from "react";
import { Link, useLoaderData, useNavigate } from "react-router";
import { FiArrowLeft, FiCheck } from "react-icons/fi";
import { buttonClass } from "../../../components/ui/buttonStyles";
import type { TestSetupData } from "../loaders";
import TrackRecordPanel from "../components/TrackRecordPanel";
import TestHistory from "../components/TestHistory";
import {
  DEFAULT_TIMER_SECONDS,
  MAX_TIMER_SECONDS,
  MIN_TIMER_SECONDS,
  TIMER_PRESETS,
  isValidTimerSeconds,
} from "../testSession";

type TimerChoice = (typeof TIMER_PRESETS)[number] | "custom";

const RULES = [
  "The timer pauses as soon as you reveal the answer, so reading it doesn't cost you time",
  "If the timer runs out before you reveal the answer, the question expires and scores 0%",
  "Your grades calculate your test score, which is saved to your track record",
];

// One radio option, styled as a pill. The real radio input is visually
// hidden but still focusable; the label shows its checked and focused
// states (has-checked, has-focus-visible).
const pill =
  "inline-flex min-h-11 cursor-pointer items-center rounded-[10px] border border-line-300 bg-surface-200 px-4 font-mono text-[15px] text-light-100 hover:border-muted-200 has-checked:border-green-100 has-checked:bg-green-tint has-checked:text-green-0 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-green-0 motion-safe:transition-colors";

// The custom seconds field: neutral like a pill, and green like a checked
// one while it holds the time that will be used.
const customField =
  "min-h-11 w-24 rounded-[10px] border px-3 font-mono text-[15px] placeholder:text-muted-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-0 aria-invalid:border-red-edge motion-safe:transition-colors";
const customIdle = "border-line-300 bg-surface-200 text-light-0";
const customChosen = "border-green-100 bg-green-tint text-green-0";

// /test/:subjectId/:setId — what the test covers, the rules, and the time
// per question, with the student's track record beside it (below it on
// narrower screens), then a table of every past attempt. Begin starts the test at .../session?timer=N; the
// timer is in the URL so a refresh keeps it. Shown inside SubjectLayout.
function TestSetup() {
  const { subject, set, trackRecord, history } = useLoaderData<TestSetupData>();
  const navigate = useNavigate();
  const count = set.cards.length;

  const [choice, setChoice] = useState<TimerChoice>(DEFAULT_TIMER_SECONDS);
  const [custom, setCustom] = useState("");
  const [error, setError] = useState<string | null>(null);
  const customRef = useRef<HTMLInputElement>(null);
  const legendId = useId();
  const customId = useId();
  const rangeId = useId();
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
    // From xl the track record sits beside the form, and their bottom edges
    // always line up, whichever is longer:
    // - Grid items stretch by default, so when the left column is taller,
    //   the track record runs from just below the back link (mt-8) down to
    //   the bottom of the form.
    // - When the track record is taller, the left column (stretched the same
    //   way) is a flex column and the form grows (flex-1) to fill it. Inside
    //   the form the fieldset takes the extra height, so Begin Test sits at
    //   the bottom, level with the track record's last row.
    <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_300px]">
      <div className="xl:flex xl:flex-col">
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
          <p className="mt-3 max-w-[640px] text-muted-100">{set.description}</p>
          <p className="mt-3 mb-4 font-mono text-[13px] text-muted-200">
            {count} {count === 1 ? "question" : "questions"}
          </p>
        </header>

        <ul className="flex flex-col gap-2.5">
          {RULES.map((rule) => (
            <li key={rule} className="flex gap-3 text-[14px] text-light-200">
              <FiCheck
                aria-hidden="true"
                className="mt-1 flex-none text-green-0"
              />
              {rule}
            </li>
          ))}
        </ul>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-5 max-w-[640px] rounded-[20px] border border-line-200 bg-surface-100 p-6 sm:px-7 xl:flex xl:flex-1 xl:flex-col"
        >
          <fieldset aria-labelledby={legendId} className="xl:flex-1">
            {/* A <legend> can't be laid out freely, so a heading-styled <p>
              names the group through aria-labelledby instead. */}
            <p
              id={legendId}
              className="font-display text-lg font-semibold text-light-0"
            >
              Time Per Question
            </p>
            <div className="mt-3 flex flex-wrap items-start gap-5">
              {TIMER_PRESETS.map((seconds) => (
                <label key={seconds} className={pill}>
                  <input
                    type="radio"
                    name="timer"
                    value={seconds}
                    checked={choice === seconds}
                    onChange={() => {
                      setChoice(seconds);
                      setCustom("");
                      setError(null);
                    }}
                    className="sr-only"
                  />
                  {seconds}s
                </label>
              ))}
              {/* No Custom option to pick: typing a duration chooses it,
                and picking a preset clears it. Emptying the field goes back
                to the default. */}
              <div>
                <span className="inline-flex items-center gap-2">
                  <input
                    ref={customRef}
                    id={customId}
                    type="number"
                    inputMode="numeric"
                    min={MIN_TIMER_SECONDS}
                    max={MAX_TIMER_SECONDS}
                    step={1}
                    value={custom}
                    onChange={(e) => {
                      setCustom(e.target.value);
                      setChoice(
                        e.target.value === ""
                          ? DEFAULT_TIMER_SECONDS
                          : "custom",
                      );
                      setError(null);
                    }}
                    aria-invalid={error !== null}
                    aria-describedby={error ? `${rangeId} ${errorId}` : rangeId}
                    placeholder="45"
                    className={`${customField} ${choice === "custom" ? customChosen : customIdle}`}
                  />
                  <span className="font-mono text-[15px] text-muted-200">
                    s
                  </span>
                </span>
                <p className="mt-1 font-mono text-[12px] text-muted-200">
                  <label htmlFor={customId}>
                    Custom <span className="sr-only">seconds per question</span>
                  </label>
                  <span aria-hidden="true"> · </span>
                  <span id={rangeId}>
                    {MIN_TIMER_SECONDS}–{MAX_TIMER_SECONDS}s
                  </span>
                </p>
              </div>
            </div>
            {error && (
              <p id={errorId} className="mt-3 text-[14px] text-red-0">
                {error}
              </p>
            )}
          </fieldset>

          <button
            type="submit"
            className={buttonClass("primary", "mt-3 self-start")}
          >
            Begin Test
          </button>
        </form>
      </div>

      <TrackRecordPanel record={trackRecord} className="xl:mt-8" />

      {/* Spans both columns: as wide as the form's column and the track
          record together. */}
      <TestHistory setId={set.id} history={history} className="xl:col-span-2" />
    </div>
  );
}

export default TestSetup;
