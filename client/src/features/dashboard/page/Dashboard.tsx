import { useLoaderData } from "react-router";
import type { DashboardData } from "../loader";

// /dashboard — the student's report card: scores by subject and set, what
// needs review, recent tests, and study and test activity. Every number
// comes from the loader (see dashboardLoader).
//
// FIRST PASS: below the header is a plain readout of the loader's data, to
// check the numbers. Each part is replaced by its own component in the
// next slices.
function Dashboard() {
  const {
    overview,
    study,
    tests,
    subjects,
    needsReview,
    masteredSets,
    testedSets,
  } = useLoaderData<DashboardData>();
  const sets = (list: typeof testedSets) =>
    list.map((s) => `${s.title} ${s.score}%`).join(", ") || "—";

  const activeDays = (weeks: DashboardData["study"]["weeks"]) =>
    weeks.flat().filter((d) => d.count > 0).length;

  return (
    <div className="page-container py-10">
      <header className="max-w-[640px]">
        <h1 className="font-display text-[40px] leading-[1.1] font-semibold tracking-[-0.02em] text-light-0">
          Dashboard
        </h1>
        <p className="mt-4 text-muted-100">
          Your latest test on each set, how your subjects compare, and how often
          you've been practicing.
        </p>
      </header>

      <dl className="mt-8 grid gap-x-8 gap-y-2 font-mono text-[14px] text-light-200 sm:grid-cols-[max-content_1fr]">
        <dt className="text-muted-200">Overall average</dt>
        <dd>{overview.average === null ? "—" : `${overview.average}%`}</dd>
        <dt className="text-muted-200">Tests taken</dt>
        <dd>{overview.testsTaken}</dd>
        <dt className="text-muted-200">Questions answered / mastered</dt>
        <dd>
          {overview.questionsAnswered} / {overview.questionsMastered}
        </dd>
        <dt className="text-muted-200">Strongest / weakest</dt>
        <dd>
          {overview.strongest?.name ?? "—"} / {overview.weakest?.name ?? "—"}
        </dd>

        <dt className="text-muted-200">Study streak</dt>
        <dd>
          current {study.streaks.current}, longest {study.streaks.longest},{" "}
          {activeDays(study.weeks)} active days in {study.weeks.length} weeks
        </dd>
        <dt className="text-muted-200">Test streak</dt>
        <dd>
          current {tests.streaks.current}, longest {tests.streaks.longest},{" "}
          {activeDays(tests.weeks)} active days in {tests.weeks.length} weeks
        </dd>

        <dt className="text-muted-200">Subjects</dt>
        <dd>
          <ul>
            {subjects.map((s) => (
              <li key={s.subjectId}>
                {s.name} {s.score}% (best {s.best.title}
                {s.weakest && `, weakest ${s.weakest.title}`}):{" "}
                {s.sets
                  .map((set) => `${set.title} ${set.score ?? "untested"}`)
                  .join(" · ")}
              </li>
            ))}
          </ul>
        </dd>

        <dt className="text-muted-200">Needs review</dt>
        <dd>{sets(needsReview)}</dd>
        <dt className="text-muted-200">Mastered sets</dt>
        <dd>{sets(masteredSets)}</dd>
        <dt className="text-muted-200">Test history</dt>
        <dd>{sets(testedSets)}</dd>
      </dl>
    </div>
  );
}

export default Dashboard;
