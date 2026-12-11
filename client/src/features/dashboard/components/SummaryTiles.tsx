import { Link } from "react-router";
import InfoTooltip from "../../../components/ui/InfoTooltip";
import ScoreDonut from "../../../components/ui/ScoreDonut";
import type { Overview, SubjectSummary } from "../types";
import { rowButtonPrimary, rowButtonSecondary } from "./tableStyles";

const tile = "rounded-[20px] border border-line-200 bg-surface-100 p-5";
const tileLabel = "font-display text-[15px] text-muted-100";

// The top row of the dashboard: the overall average with an ⓘ saying how
// it's worked out, the three counts (bare, with lines between them, not in
// a tile), and the strongest and weakest subjects with links to study or
// test them. Four columns on wide screens, two on tablets, one on phones.
function SummaryTiles({ overview }: { overview: Overview }) {
  const { average, testsTaken, questionsAnswered, questionsMastered } =
    overview;
  const stats = [
    ["Tests Taken", testsTaken],
    ["Questions Answered", questionsAnswered],
    ["Questions Mastered", questionsMastered],
  ] as const;

  return (
    <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
      <div className={tile}>
        <div className="flex items-center justify-center gap-1">
          <h2 className={tileLabel}>Overall Average</h2>
          <InfoTooltip
            label="About Overall Average"
            text="The average of your latest score on every set you've tested. Each set counts once, and sets you haven't tested don't count."
          />
        </div>
        <div className="mt-3 flex justify-center">
          {average === null ? (
            <p className="py-8 text-muted-200">No tests yet</p>
          ) : (
            <ScoreDonut score={average} size="lg" />
          )}
        </div>
      </div>

      <dl className="flex flex-col justify-center divide-y divide-line-200">
        {stats.map(([label, value]) => (
          <div
            key={label}
            className="flex items-baseline justify-between gap-4 py-4"
          >
            <dt className={tileLabel}>{label}</dt>
            <dd className="font-mono text-lg text-light-0">{value}</dd>
          </div>
        ))}
      </dl>

      <SubjectTile label="Strongest Subject" subject={overview.strongest} />
      <SubjectTile label="Weakest Subject" subject={overview.weakest} />
    </div>
  );
}

// A subject's name, centered under its label, with links to study it and
// to pick one of its sets to test. "—" and no links when there isn't one
// (no tests, or only one subject tested for Weakest).
function SubjectTile({
  label,
  subject,
}: {
  label: string;
  subject: SubjectSummary | null;
}) {
  return (
    <div className={`${tile} flex flex-col items-center text-center`}>
      <h2 className={tileLabel}>{label}</h2>
      <div className="flex flex-1 flex-col items-center justify-center py-4">
        <p className="font-display text-[28px] font-semibold text-light-0">
          {subject?.name ?? "—"}
        </p>
        {subject && (
          <p className=" text-[13px] text-muted-200">
            Average Score: {subject.score}%
          </p>
        )}
      </div>
      {subject && (
        <div className="flex gap-3 mt-2">
          <Link
            to={`/study/${subject.subjectSlug}`}
            aria-label={`Study ${subject.name}`}
            className={rowButtonSecondary}
          >
            Study
          </Link>
          <Link
            to={`/test/${subject.subjectSlug}`}
            aria-label={`Test ${subject.name}`}
            className={rowButtonPrimary}
          >
            Test
          </Link>
        </div>
      )}
    </div>
  );
}

export default SummaryTiles;
