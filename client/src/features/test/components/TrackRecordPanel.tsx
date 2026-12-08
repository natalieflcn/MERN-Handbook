import { useId } from "react";
import ScoreBar from "../../../components/ui/ScoreBar";
import ScoreDonut from "../../../components/ui/ScoreDonut";
import { formatDuration } from "../../study/formatDuration";
import type { TrackRecord } from "../trackRecord";
import ScoringInfo from "./ScoringInfo";

// Made-up numbers drawn blurred behind the "No attempts yet" message, so the
// empty panel previews what it will hold.
const SAMPLE: TrackRecord = {
  attempts: 3,
  lastTakenAt: Date.UTC(2026, 0, 12, 12),
  latest: 76,
  average: 64,
  best: 76,
  lowest: 48,
  fastestMs: 52_000,
  slowestMs: 98_000,
};

// The student's history with this set, beside the test setup form. `record`
// is null if they've never taken this test.
function TrackRecordPanel({
  record,
  className = "",
}: {
  record: TrackRecord | null;
  className?: string;
}) {
  const headingId = useId();

  return (
    <section
      aria-labelledby={headingId}
      className={`rounded-[20px] border border-line-200 bg-surface-100 p-5  sm:p-6 ${className}`}
    >
      <div className="flex items-center justify-between gap-3">
        <h2
          id={headingId}
          className="font-display text-xl font-semibold text-light-0"
        >
          Track Record
        </h2>
        <ScoringInfo />
      </div>

      {record ? <Stats record={record} /> : <NoAttempts />}
    </section>
  );
}

function Stats({ record }: { record: TrackRecord }) {
  const lastTaken = new Date(record.lastTakenAt);

  return (
    <>
      <p className="mt-1 text-[14px] text-muted-200">
        {record.attempts} {record.attempts === 1 ? "attempt" : "attempts"} ·
        Last taken{" "}
        <time dateTime={lastTaken.toISOString()}>
          {lastTaken.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })}
        </time>
      </p>

      <dl className="mt-5 flex flex-col gap-5">
        {/* flex-row-reverse: the donut shows first, but the label still
            comes before its value in the reading order. */}
        <div className="flex flex-row-reverse items-center justify-end gap-4">
          <dt className="font-display text-[15px] font-semibold text-light-0">
            Latest Score
          </dt>
          <dd>
            <ScoreDonut score={record.latest} />
          </dd>
        </div>
        <ScoreRow label="Average Score" score={record.average} />
        <ScoreRow label="Best Score" score={record.best} />
        <ScoreRow label="Lowest Score" score={record.lowest} />
      </dl>

      <p className="mt-6 text-[13px] text-muted-200">Time on the Clock</p>
      <dl className="mt-2 grid grid-cols-2 gap-3">
        <TimeTile label="Fastest Test" ms={record.fastestMs} />
        <TimeTile label="Slowest Test" ms={record.slowestMs} />
      </dl>
    </>
  );
}

function ScoreRow({ label, score }: { label: string; score: number }) {
  return (
    <div>
      <dt className="text-[14px] text-light-200">{label}</dt>
      <dd className="mt-1.5 flex items-center gap-3">
        <span className="flex-1">
          <ScoreBar score={score} />
        </span>
        <span className="w-11 text-right font-mono text-[14px] text-light-0">
          {score}%
        </span>
      </dd>
    </div>
  );
}

function TimeTile({ label, ms }: { label: string; ms: number }) {
  return (
    <div className="rounded-xl bg-surface-200 p-3">
      <dt className="text-[13px] text-muted-200">{label}</dt>
      <dd className="mt-0.5 font-display text-xl font-bold text-light-0">
        {formatDuration(ms)}
      </dd>
    </div>
  );
}

// Sample stats, blurred and inert (screen readers skip them, nothing in
// them can be focused), under a dark fade with the message on top. The
// heading and its ⓘ button stay outside, sharp and usable.
function NoAttempts() {
  return (
    <div className="relative mt-1">
      <div inert className="blur-xs select-none">
        <Stats record={SAMPLE} />
      </div>

      <div className="absolute inset-0 grid place-items-center rounded-xl bg-linear-to-b from-dark-200/40 to-dark-200/90 p-2">
        <div className="rounded-[20px] border border-green-edge bg-green-tint p-5 text-center shadow-2xl shadow-dark-200">
          <p className="font-display text-lg font-semibold text-light-0">
            No Attempts Yet
          </p>
          <p className="mt-2 text-[14px] px-1 text-light-200">
            Take this test once to begin tracking your progress.
          </p>
          <p className="mt-2 text-[14px] px-2 text-light-200">
            Your scores and times will appear here.
          </p>
        </div>
      </div>
    </div>
  );
}

export default TrackRecordPanel;
