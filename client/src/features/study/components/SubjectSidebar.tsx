import { useState } from "react";
import { Link } from "react-router";
import { FiChevronDown } from "react-icons/fi";
import type { Subject } from "../types";

interface SubjectSidebarProps {
  // Which section the links go to: "/study" or "/test".
  basePath: string;
  subjects: Subject[];
  // The subject whose page or set is open. None when the URL names a
  // subject that doesn't exist.
  selectedId?: string;
  // The set whose overview is open, if any.
  selectedSetId?: string;
}

// Every subject, each with a caret to show or hide its sets. On large screens
// the Study page fits the screen, so the sidebar fills its column's full
// height without moving and only its list scrolls.
function SubjectSidebar({
  basePath,
  subjects,
  selectedId,
  selectedSetId,
}: SubjectSidebarProps) {
  // Which subjects are expanded. Starts with the selected one open.
  const [expanded, setExpanded] = useState<Set<string>>(
    () => new Set(selectedId ? [selectedId] : []),
  );

  // Selecting a subject (a link, or the browser's back button) also opens
  // it, so its sets are visible. This runs during render, not in an effect:
  // React re-renders straight away with the new state, before painting.
  const [openedFor, setOpenedFor] = useState(selectedId);
  if (openedFor !== selectedId) {
    setOpenedFor(selectedId);
    if (selectedId) setExpanded((prev) => new Set(prev).add(selectedId));
  }

  function toggle(subjectId: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(subjectId)) next.delete(subjectId);
      else next.add(subjectId);
      return next;
    });
  }

  return (
    <nav
      aria-label="Subjects"
      className="flex flex-col rounded-2xl border border-line-200 bg-surface-100 lg:min-h-0"
    >
      {/* Back to the section's own page (/study or /test), which lists
          every subject. p-3 plus the link's px-2 py-1 keeps the old
          header's spacing. */}
      <div className="border-b border-line-200 p-3">
        <Link
          to={basePath}
          className="block rounded-lg px-2 py-1 font-mono text-[12px] tracking-[0.12em] text-muted-200 hover:text-green-0 focus-visible:outline-2 focus-visible:outline-green-0 motion-safe:transition-colors"
        >
          SUBJECTS · {subjects.length}
        </Link>
      </div>

      {/* overscroll-contain: reaching the end of the list doesn't start
          scrolling the page behind it. */}
      {/* pr-4 keeps the carets clear of the scrollbar. */}
      <ul className="flex scrollbar-subtle flex-col gap-1 overflow-y-auto overscroll-contain p-3 pr-4 lg:min-h-0 lg:flex-1">
        {subjects.map((s) => {
          const selected = s.id === selectedId;
          // "page" when this subject's own page is open; "true" (part of
          // where you are) when one of its sets is open instead.
          const subjectCurrent = selected
            ? selectedSetId
              ? "true"
              : "page"
            : undefined;
          const open = expanded.has(s.id);
          const listId = `sidebar-sets-${s.id}`;

          return (
            <li key={s.id}>
              <div className="flex items-center gap-1">
                <Link
                  to={`${basePath}/${s.slug}`}
                  aria-current={subjectCurrent}
                  className="min-w-0 flex-1 truncate rounded-lg px-3 py-2 text-left font-semibold text-light-200 hover:bg-surface-200 hover:text-light-0 focus-visible:outline-2 focus-visible:outline-green-0 aria-[current]:text-green-0 motion-safe:transition-colors"
                >
                  {s.name}
                </Link>
                <button
                  type="button"
                  onClick={() => toggle(s.id)}
                  aria-expanded={open}
                  aria-controls={listId}
                  aria-label={`${open ? "Hide" : "Show"} ${s.name} sets`}
                  className="grid size-9 flex-none cursor-pointer place-items-center rounded-lg text-muted-200 hover:bg-surface-200 hover:text-light-0 focus-visible:outline-2 focus-visible:outline-green-0 motion-safe:transition-colors"
                >
                  <FiChevronDown
                    aria-hidden="true"
                    className={`motion-safe:transition-transform ${open ? "rotate-180" : ""}`}
                  />
                </button>
              </div>

              {/* The subject's sets, each linking to its overview (Study) or
                  test setup (Test). */}
              <ul
                id={listId}
                hidden={!open}
                className="mt-1 mb-2 ml-4 border-l border-line-300 pl-2"
              >
                {s.sets.map((set) => (
                  <li key={set.id}>
                    <Link
                      to={`${basePath}/${s.slug}/${set.slug}`}
                      aria-current={
                        selected && set.id === selectedSetId
                          ? "page"
                          : undefined
                      }
                      className="flex items-baseline justify-between gap-3 rounded-md px-2 py-1.5 text-[14px] text-muted-100 hover:bg-surface-200 hover:text-green-0 focus-visible:outline-2 focus-visible:outline-green-0 aria-[current]:bg-surface-200 aria-[current]:text-green-0"
                    >
                      <span className="min-w-0 truncate">{set.name}</span>{" "}
                      <span className="flex-none font-mono text-[12px] text-muted-200">
                        {set.cardCount}{" "}
                        <span className="sr-only">questions</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export default SubjectSidebar;
