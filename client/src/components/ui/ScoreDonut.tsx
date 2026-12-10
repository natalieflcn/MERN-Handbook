import { scoreTone } from "./scoreTone";

const RADIUS = 40;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const SIZES = {
  // Table rows (the dashboard's tables).
  sm: { box: "size-14", text: "text-[13px]" },
  md: { box: "size-24", text: "text-xl" },
  lg: { box: "size-28", text: "text-2xl" },
  // The admin dashboard's Platform Average.
  xl: { box: "size-36", text: "text-3xl" },
};

// A ring filled to `score` percent, with the percentage in the middle. The
// ring is decorative; the number is real text, so it's what gets read out.
function ScoreDonut({
  score,
  size = "md",
}: {
  score: number;
  size?: keyof typeof SIZES;
}) {
  const { box, text } = SIZES[size];
  return (
    <div className={`relative flex-none ${box}`}>
      <svg
        aria-hidden="true"
        viewBox="0 0 100 100"
        className={`${box} -rotate-90`}
      >
        <circle
          cx="50"
          cy="50"
          r={RADIUS}
          fill="none"
          strokeWidth="10"
          className="stroke-line-200"
        />
        <circle
          cx="50"
          cy="50"
          r={RADIUS}
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - score / 100)}
          className={scoreTone(score).stroke}
        />
      </svg>
      <span
        className={`absolute inset-0 grid place-items-center font-display font-bold text-light-0 ${text}`}
      >
        {score}%
      </span>
    </div>
  );
}

export default ScoreDonut;
