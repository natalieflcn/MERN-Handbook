import type { ContentStatus } from "../../../content/types";

// Text on its tint, each well over 4.5:1: green-0 on green-tint,
// amber-0 on amber-tint, muted-100 on surface-200.
const STYLES: Record<ContentStatus, string> = {
  published: "border-green-edge bg-green-tint text-green-0",
  draft: "border-amber-edge bg-amber-tint text-amber-0",
  archived: "border-line-300 bg-surface-200 text-muted-100",
};

const LABELS: Record<ContentStatus, string> = {
  published: "Published",
  draft: "Draft",
  archived: "Archived",
};

// A small pill naming a subject's or set's status. The word carries the
// meaning; the color only repeats it.
function StatusBadge({ status }: { status: ContentStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[12px] font-medium whitespace-nowrap ${STYLES[status]}`}
    >
      {LABELS[status]}
    </span>
  );
}

export default StatusBadge;
