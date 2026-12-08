import { useId, useRef } from "react";
import { FiClock, FiInfo } from "react-icons/fi";
import { buttonClass } from "../../../components/ui/buttonStyles";
import { GRADE_OPTIONS } from "../../study/grades";
import { EXPIRED_PERCENT, GRADE_PERCENT } from "../testSession";

// An ⓘ button that explains how a test score is worked out, shown beside
// every score (the Track Record panel and the results).
//
// The explanation is a native <dialog> opened with showModal(), which does
// the hard parts of a modal for free: focus moves into it and can't leave,
// the page behind is inert, Esc closes it, and focus returns to this button
// afterwards. Clicking the dimmed backdrop closes it too (see onClick).
// `className` is added to the button, for placing it.
function ScoringInfo({ className = "" }: { className?: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  return (
    <>
      <button
        type="button"
        aria-label="How are Tests Scored?"
        onClick={() => dialogRef.current?.showModal()}
        className={`grid size-8 flex-none place-items-center rounded-full text-muted-200 hover:bg-surface-200 hover:text-green-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-0 ${className}`}
      >
        <FiInfo aria-hidden="true" className="size-[18px]" />
      </button>

      {/* The content sits in an inner box with the padding, so a click
          whose target is the <dialog> itself can only be on the backdrop. */}
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-[20px] border border-line-200 bg-surface-100 text-light-200 backdrop:bg-dark-200/75"
      >
        <div className="p-6 sm:p-7">
          <h2
            id={titleId}
            className="font-display text-xl font-semibold text-light-0"
          >
            How are Tests Scored?
          </h2>
          <p className="mt-2 text-[15px]">
            Each question earns a percentage for the grade you give it. A
            test&apos;s score is the average across all its questions.
          </p>

          <ul className="mt-5 flex flex-col gap-2">
            {[...GRADE_OPTIONS].reverse().map((g) => (
              <li
                key={g.value}
                className="flex items-center gap-3 rounded-xl bg-surface-200 px-3 py-2.5"
              >
                <span
                  aria-hidden="true"
                  className={`grid size-7 flex-none place-items-center rounded-md border text-[13px] font-bold ${g.chipClass}`}
                >
                  {g.value}
                </span>
                <span className="flex-1 text-[15px] text-light-0">
                  <span className="sr-only">Grade {g.value}, </span>
                  {g.label}
                </span>
                <span className="font-mono text-[15px] text-light-0">
                  {GRADE_PERCENT[g.value]}%
                </span>
              </li>
            ))}
            <li className="flex items-center gap-3 rounded-xl bg-surface-200 px-3 py-2.5">
              <span
                aria-hidden="true"
                className="grid size-7 flex-none place-items-center rounded-md border border-red-edge bg-red-tint text-red-0"
              >
                <FiClock className="size-3.5" />
              </span>
              <span className="flex-1 text-[15px] text-light-0">Expired</span>
              <span className="font-mono text-[15px] text-light-0">
                {EXPIRED_PERCENT}%
              </span>
            </li>
          </ul>

          <p className="mt-4 text-[14px] text-muted-100">
            A question expires when its timer runs out before you reveal the
            answer. It&apos;s recorded as a 1, but earns nothing, since no
            answer was given in time.
          </p>

          <div className="mt-6 flex justify-end">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className={buttonClass("secondary")}
            >
              Close
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}

export default ScoringInfo;
