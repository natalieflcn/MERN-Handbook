import { scoreTone } from "./scoreTone";

// A bar filled to `score` percent, colored by score band. Decorative: show
// the number beside it.
function ScoreBar({ score }: { score: number }) {
  return (
    <div aria-hidden="true" className="h-2 rounded-full bg-line-200">
      <div
        className={`h-2 rounded-full ${scoreTone(score).bar}`}
        style={{ width: `${score}%` }}
      />
    </div>
  );
}

export default ScoreBar;
