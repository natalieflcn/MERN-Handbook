import { MAX_ANSWERS, type Grade } from "../leitner/leitner";
import { gradeOption } from "../grades";

// "Try 2 of 3" plus one small square per try: tries already made show the
// grade given this session in its color, the current try is outlined, and
// tries not yet reached are faint.
export default function TryHistory({ grades }: { grades: Grade[] }) {
  const current = grades.length + 1;

  return (
    <div className="flex items-center gap-2.5">
      <span className="text-muted-200">
        Try {current} of {MAX_ANSWERS}
      </span>
      <ol aria-label="Grades given to this card" className="flex gap-1">
        {Array.from({ length: MAX_ANSWERS }, (_, i) => {
          const grade = grades[i];
          const option = grade ? gradeOption(grade) : null;
          const isNow = i === grades.length;

          if (option) {
            return (
              <li
                key={i}
                className={`grid size-6 place-items-center rounded-md border text-[12px] font-bold ${option.chipClass}`}
              >
                <span aria-hidden="true">{option.value}</span>
                <span className="sr-only">
                  Try {i + 1}: graded {option.value}, {option.label}
                </span>
              </li>
            );
          }
          return (
            <li
              key={i}
              aria-current={isNow ? "step" : undefined}
              className={`size-6 rounded-md border ${
                isNow ? "border-muted-200 border-dashed" : "border-line-300"
              }`}
            >
              <span className="sr-only">
                Try {i + 1}: {isNow ? "now" : "not yet"}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
