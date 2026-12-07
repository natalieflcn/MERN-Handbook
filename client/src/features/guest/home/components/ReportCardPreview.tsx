// A sample report card for the Dashboard section of the landing page. The
// numbers are made up for display.

const SUBJECT = "React.js";
const SETS = [
  { name: "Components, Props, and JSX", score: 94 },
  { name: "State and Hooks", score: 75 },
  { name: "Effects and Data Fetching", score: 58 },
  { name: "Performance Optimization", score: 39 },
];
// The mean of the set scores, rounded to a whole percent.
const OVERALL_AVERAGE = Math.round(
  SETS.reduce((sum, set) => sum + set.score, 0) / SETS.length,
);

const byScore = [...SETS].sort((a, b) => b.score - a.score);
const strongest = byScore[0];
const weakest = byScore[byScore.length - 1];
const reviewNext = byScore.slice(-2).reverse(); // the two lowest, weakest first

// Colors by score band, using the grade palette: the two greens of grades 4
// and 3, the orange of grade 2, then two reds. Every bar and the donut also
// show the percentage as text, so color is never the only way to read it.
function scoreTone(score: number) {
  if (score >= 90) return { bar: "bg-green-100", stroke: "stroke-green-100" };
  if (score >= 70) return { bar: "bg-green-0", stroke: "stroke-green-0" };
  if (score >= 60) return { bar: "bg-orange-100", stroke: "stroke-orange-100" };
  if (score >= 40) return { bar: "bg-red-0", stroke: "stroke-red-0" };
  return { bar: "bg-red-100", stroke: "stroke-red-100" };
}

function ScoreBar({ score }: { score: number }) {
  return (
    <div className="h-2 rounded-full bg-line-200">
      <div
        className={`h-2 rounded-full ${scoreTone(score).bar}`}
        style={{ width: `${score}%` }}
      />
    </div>
  );
}

function Donut({ score }: { score: number }) {
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className="relative mx-auto size-24">
      <svg viewBox="0 0 100 100" className="size-24 -rotate-90">
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          strokeWidth="10"
          className="stroke-line-200"
        />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - score / 100)}
          className={scoreTone(score).stroke}
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center font-display text-xl font-bold text-light-0">
        {score}%
      </span>
    </div>
  );
}

function SetTile({
  label,
  name,
  score,
}: {
  label: string;
  name: string;
  score: number;
}) {
  return (
    <div className="flex flex-col rounded-xl bg-surface-200 p-4">
      <span className="text-[13px] text-muted-200">{label}</span>
      <span className="mt-1.5 mb-4 text-[15px] leading-snug font-medium text-light-0">
        {name}
      </span>
      <span className="mt-auto mb-1.5 font-mono text-xs text-muted-100">
        {score}%
      </span>
      <ScoreBar score={score} />
    </div>
  );
}

interface ReportCardPreviewProps {
  className?: string;
}

// Shown as one described image: it's a picture of the dashboard, so its parts
// (including the "Review" labels) aren't separately interactive.
function ReportCardPreview({ className = "" }: ReportCardPreviewProps) {
  const label =
    `Sample report card for ${SUBJECT}. Overall average ${OVERALL_AVERAGE}%. ` +
    `Strongest set: ${strongest.name}, ${strongest.score}%. ` +
    `Weakest set: ${weakest.name}, ${weakest.score}%. ` +
    `Review next: ${reviewNext.map((d) => `${d.name}, ${d.score}%`).join("; ")}.`;

  return (
    <div
      role="img"
      aria-label={label}
      className={`min-w-0 rounded-[20px] border border-line-200 bg-surface-100 p-6 sm:p-7 ${className}`}
    >
      <div className="flex items-start ">
        <div>
          <p className="text-sm text-muted-200">Dashboard</p>
          <p className="font-display text-[28px] leading-tight font-bold text-light-0">
            {SUBJECT}
          </p>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-[repeat(auto-fit,minmax(130px,1fr))] gap-3">
        <div className="flex flex-col rounded-xl bg-surface-200 p-4">
          <span className="text-[13px] text-muted-200">Overall Average</span>
          <div className="mt-3 flex flex-1 items-center">
            <Donut score={OVERALL_AVERAGE} />
          </div>
        </div>
        <SetTile
          label="Strongest Set"
          name={strongest.name}
          score={strongest.score}
        />
        <SetTile
          label="Weakest Set"
          name={weakest.name}
          score={weakest.score}
        />
      </div>

      <p className="mt-6 mb-2.5 text-[13px] text-muted-200">
        Recommended Sets to Review
      </p>
      <div className="flex flex-col gap-3">
        {reviewNext.map((d) => (
          <div key={d.name} className="rounded-xl bg-surface-200 p-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[15px] font-medium text-light-0">
                {d.name}
              </span>
              <span className="rounded-lg border border-light-200 px-3 py-1 text-[13px] font-semibold text-light-0">
                Review
              </span>
            </div>
            <span className="mt-2 mb-1.5 block font-mono text-xs text-muted-100">
              {d.score}%
            </span>
            <ScoreBar score={d.score} />
          </div>
        ))}
      </div>
    </div>
  );
}

export default ReportCardPreview;
