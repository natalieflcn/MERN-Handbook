// One figure on a profile: its label and what to show. Numbers get
// thousands separators; text (a date, "Never") is shown as given.
export interface ProfileStat {
  label: string;
  value: number | string;
}

const format = (value: number | string) =>
  typeof value === "number" ? value.toLocaleString("en-US") : value;

// The figures across the top of a user's profile: the label above, the
// figure large below. Two looks:
// - "tiles" (an admin's): each in its own panel, in the dashboards' tile
//   style. One column on phones, two on tablets, then all in one row.
// - "flat" (a student's): straight on the page, with a thin vertical line
//   between them once they fit in one row. Two to a row before that,
//   without lines (a line would also land on the second row's left edge).
function ProfileStats({
  stats,
  variant = "tiles",
}: {
  stats: ProfileStat[];
  variant?: "tiles" | "flat";
}) {
  if (variant === "flat") {
    return (
      <dl className="grid grid-cols-2 gap-y-6 lg:flex lg:divide-x lg:divide-line-200">
        {stats.map(({ label, value }) => (
          <div key={label} className="lg:flex-1 lg:px-8 lg:first:pl-0">
            <dt className="font-display text-[15px] text-muted-100">{label}</dt>
            <dd className="mt-2 font-display text-[32px] leading-tight font-semibold text-light-0">
              {format(value)}
            </dd>
          </div>
        ))}
      </dl>
    );
  }

  return (
    <dl
      className={`grid gap-4 sm:grid-cols-2 ${
        stats.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"
      }`}
    >
      {stats.map(({ label, value }) => (
        <div
          key={label}
          className="rounded-[20px] border border-line-200 bg-surface-100 p-5"
        >
          <dt className="font-display text-[15px] text-muted-100">{label}</dt>
          <dd className="mt-2 font-display text-[32px] leading-tight font-semibold text-light-0">
            {format(value)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export default ProfileStats;
