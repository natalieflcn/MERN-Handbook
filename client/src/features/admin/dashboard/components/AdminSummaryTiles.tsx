import InfoTooltip from "../../../../components/ui/InfoTooltip";
import ScoreDonut from "../../../../components/ui/ScoreDonut";
import { ACTIVE_DAYS, type PlatformOverview } from "../rankings";

// The student dashboard's tile looks (SummaryTiles).
const tile = "rounded-[20px] border border-line-200 bg-surface-100 p-5";
const tileLabel = "font-display text-[15px] text-muted-100";

const count = (n: number) => n.toLocaleString("en-US");

// The top row of the admin dashboard, laid out like the student one: the
// platform average in a donut, two columns of counts (students, then
// activity), and the cards created: by the logged-in admin (`yourCards`)
// above, by every admin below. Four columns on wide screens, where the
// cards tile is narrower than the rest; two on tablets, one on phones.
function AdminSummaryTiles({
  overview,
  yourCards,
}: {
  overview: PlatformOverview;
  yourCards: number;
}) {
  const students: Count[] = [
    ["Students", overview.students, "Every student account."],
    [
      "Active This Week",
      overview.activeStudents,
      `Students who took a test or finished a study session in the last ${ACTIVE_DAYS} days.`,
    ],
    [
      "New This Week",
      overview.newStudents,
      `Students who joined in the last ${ACTIVE_DAYS} days.`,
    ],
  ];
  const activity: Count[] = [
    [
      "Tests Taken",
      overview.testsTaken,
      "Every test students have finished, retakes included.",
    ],
    [
      "Study Sessions",
      overview.studySessions,
      "Every study session students have finished. Sessions left partway aren't counted.",
    ],
    [
      "Questions Answered",
      overview.questionsAnswered,
      "Every answer graded in a test, retakes included.",
    ],
  ];

  return (
    <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[0.8fr_1fr_1fr_0.6fr]">
      <div className={tile}>
        <div className="flex items-center justify-center gap-1">
          <h2 className={tileLabel}>Platform Average</h2>
          <InfoTooltip
            label="About Platform Average"
            text="The average of every student's latest score on every set they've tested."
          />
        </div>
        <div className="mt-3 flex justify-center">
          {overview.platformAverage === null ? (
            <p className="py-8 text-muted-200">No tests yet</p>
          ) : (
            <ScoreDonut score={overview.platformAverage} size="xl" />
          )}
        </div>
      </div>

      <Counts label="Students" rows={students} />
      <Counts label="Activity" rows={activity} />

      <section className={`${tile} flex flex-col text-center`}>
        <h2 className={tileLabel}>Cards Created</h2>
        <dl className="flex flex-1 flex-col justify-center divide-y divide-line-200">
          {(
            [
              ["By You", yourCards],
              ["In Total", overview.cardsCreated],
            ] as const
          ).map(([label, value]) => (
            <div key={label} className="flex flex-col-reverse py-3">
              <dt className="text-[13px] text-muted-200">{label}</dt>
              <dd className="font-display text-[32px] font-semibold text-light-0">
                {count(value)}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}

// A count's label, its value, and what it counts (its ⓘ).
type Count = [label: string, value: number, info: string];

// Three counts with lines between them, like the student dashboard's, each
// label with its own ⓘ. The heading is for screen readers only: sighted
// users see the labels.
function Counts({ label, rows }: { label: string; rows: Count[] }) {
  return (
    <section className="flex flex-col justify-center">
      <h2 className="sr-only">{label}</h2>
      <dl className="divide-y divide-line-200">
        {rows.map(([name, value, info]) => (
          <div
            key={name}
            className="flex items-center justify-between gap-4 py-4"
          >
            <dt className={`${tileLabel} flex items-center gap-1`}>
              {name}
              <InfoTooltip label={`About ${name}`} text={info} />
            </dt>
            <dd className="font-mono text-lg text-light-0">{count(value)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default AdminSummaryTiles;
