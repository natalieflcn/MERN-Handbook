import { FiClock, FiPause } from "react-icons/fi";

interface QuestionTimerProps {
  msLeft: number;
  totalMs: number;
  paused: boolean;
}

// "0:42" or "1:30": whole seconds, rounded up, so it reads 0:01 until the
// very end rather than 0:00 with time still left.
function formatClock(ms: number): string {
  const seconds = Math.ceil(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

// The countdown on a test card: a clock badge and a bar that shrinks as time
// runs out. Not a live region: announcing every tick would drown out
// everything else for screen reader users. A time-out is announced by the
// page instead.
//
// Once paused, the bar turns light green and the clock icon becomes a pause
// icon, so the pause isn't shown by color alone.
function QuestionTimer({ msLeft, totalMs, paused }: QuestionTimerProps) {
  const low = !paused && msLeft <= 5000;
  const fill = paused ? "bg-green-0" : low ? "bg-red-100" : "bg-green-100";
  const Icon = paused ? FiPause : FiClock;

  return (
    <div className="flex min-w-40 flex-1 items-center justify-end gap-3">
      <div
        aria-hidden="true"
        className="h-1.5 max-w-40 flex-1 rounded-full bg-line-200"
      >
        <div
          className={`h-1.5 rounded-full ${fill} motion-safe:transition-[width,background-color] motion-safe:duration-300 motion-safe:ease-linear`}
          style={{ width: `${(msLeft / totalMs) * 100}%` }}
        />
      </div>
      <span
        className={`inline-flex items-center gap-1.5 rounded-full bg-surface-300 px-3 py-1.5 font-mono text-sm tabular-nums ${low ? "text-red-0" : "text-light-0"}`}
      >
        <Icon aria-hidden="true" className="size-[15px]" />
        <span className="sr-only">
          {paused ? "Timer paused at " : "Time left: "}
        </span>
        {formatClock(msLeft)}
      </span>
    </div>
  );
}

export default QuestionTimer;
