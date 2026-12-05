// How each Study Mode grade affects the next draw, for the Study section of the
// landing page. Built as a real list (not an image) so screen readers can read
// each grade and what it does.

interface Grade {
  value: number;
  label: string;
  description: string;
  // Relative draw weight for the next card (see project-overview.md). 0 means
  // the card is mastered and leaves the session.
  weight: number;
  rowClass: string;
  badgeClass: string;
  inkClass: string;
}

const GRADES: Grade[] = [
  {
    value: 1,
    label: "Don't know",
    description: "I don't understand this",
    weight: 3,
    rowClass: "border-red-edge bg-red-tint",
    badgeClass: "bg-red-100 text-light-0",
    inkClass: "text-red-0",
  },
  {
    value: 2,
    label: "Shaky",
    description: "I understand this but can't recall it reliably",
    weight: 2,
    rowClass: "border-orange-200/50 bg-orange-200/10",
    badgeClass: "bg-orange-100 text-light-0",
    inkClass: "text-orange-0",
  },
  {
    value: 3,
    label: "Almost",
    description: "I know this but need sharper terminology",
    weight: 1,
    rowClass: "border-green-edge bg-green-tint",
    badgeClass: "bg-green-0 text-dark-200",
    inkClass: "text-green-0",
  },
  {
    value: 4,
    label: "Mastered",
    description: "I can explain this exactly like an engineer",
    weight: 0,
    rowClass: "border-green-100 bg-green-deep",
    badgeClass: "bg-green-100 text-dark-200",
    inkClass: "text-light-0",
  },
];

// The highest weight, so every row shows the same number of card slots.
const MAX_WEIGHT = 3;

// Three small card slots: one filled per unit of weight, the rest empty
// outlines. A quick visual of "this card has 2 of 3 entries in the draw".
function WeightCards({
  weight,
  inkClass,
}: {
  weight: number;
  inkClass: string;
}) {
  return (
    <span aria-hidden="true" className={`flex gap-1 ${inkClass}`}>
      {Array.from({ length: MAX_WEIGHT }, (_, i) => (
        <span
          key={i}
          className={`h-3.5 w-2.5 rounded-[3px] border border-current ${
            i < weight ? "bg-current opacity-80" : "opacity-40"
          }`}
        />
      ))}
    </span>
  );
}

interface LeitnerScalePreviewProps {
  className?: string;
}

function LeitnerScalePreview({ className = "" }: LeitnerScalePreviewProps) {
  return (
    <div
      className={`min-w-0 rounded-[20px] border border-line-200 bg-surface-100 p-6 sm:p-7 ${className}`}
    >
      <div className="grid grid-cols-[1fr_7.75rem] gap-4 text-[13px] text-muted-200">
        <span>You grade the card</span>
        <span>Reappears next</span>
      </div>

      <ol
        aria-label="How each grade affects the next card"
        className="mt-3 flex flex-col gap-2.5"
      >
        {GRADES.map((g) => (
          <li
            key={g.value}
            className={`grid grid-cols-[1fr_7rem] items-center gap-6 rounded-xl border p-3 ${g.rowClass}`}
          >
            <div className="flex min-w-0 items-center gap-3.5">
              <span
                aria-hidden="true"
                className={`grid size-11 flex-none place-items-center rounded-[10px] font-display text-2xl font-bold ${g.badgeClass}`}
              >
                {g.value}
              </span>
              <span className="min-w-0">
                <span className="block font-display text-[17px] leading-tight font-semibold text-light-0">
                  <span className="sr-only">Grade {g.value}: </span>
                  {g.label}
                </span>
                <span className="block text-[13px] leading-snug text-light-200">
                  {g.description}
                </span>
              </span>
            </div>

            <span className="flex flex-col gap-1.5">
              <span
                className={`font-display text-xl leading-none font-bold flex gap-1 items-center ${g.inkClass}`}
              >
                {g.weight}×{" "}
                <span className="font-extralight text-base">as likely</span>
                <span className="sr-only">
                  {g.weight === 0
                    ? ": mastered, it leaves the session"
                    : " as likely to come up next"}
                </span>
              </span>
              <WeightCards weight={g.weight} inkClass={g.inkClass} />
            </span>
          </li>
        ))}
      </ol>

      <p className="mt-5 border-t border-line-200 pt-4 text-[13px] text-muted-200">
        Every card gets at most three tries per session.
      </p>
    </div>
  );
}

export default LeitnerScalePreview;
