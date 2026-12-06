import { useState } from "react";
import { Link } from "react-router";
import { FiChevronDown } from "react-icons/fi";
import type { Subject } from "../types";

interface SubjectSidebarProps {
  subjects: Subject[];
  selectedId: string;
  onSelect: (subjectId: string) => void;
}

// Every subject, each with a caret to show or hide its sets. On large screens
// the Study page fits the screen, so the sidebar fills its column's full
// height without moving and only its list scrolls.
function SubjectSidebar({ subjects, selectedId, onSelect }: SubjectSidebarProps) {
  // Which subjects are expanded. Starts with the selected one open.
  const [expanded, setExpanded] = useState<Set<string>>(
    () => new Set([selectedId]),
  );

  function toggle(subjectId: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(subjectId)) next.delete(subjectId);
      else next.add(subjectId);
      return next;
    });
  }

  function select(subjectId: string) {
    onSelect(subjectId);
    // Picking a subject also opens it, so its sets are visible.
    setExpanded((prev) => new Set(prev).add(subjectId));
  }

  return (
    <nav
      aria-label="Subjects"
      className="flex flex-col rounded-2xl border border-line-200 bg-surface-100 lg:min-h-0"
    >
      <p className="border-b border-line-200 px-5 py-4 font-mono text-[12px] tracking-[0.12em] text-muted-200">
        SUBJECTS · {subjects.length}
      </p>

      {/* overscroll-contain: reaching the end of the list doesn't start
          scrolling the page behind it. */}
      {/* pr-4 keeps the carets clear of the scrollbar. */}
      <ul className="flex scrollbar-subtle flex-col gap-1 overflow-y-auto overscroll-contain p-3 pr-4 lg:min-h-0 lg:flex-1">
        {subjects.map((s) => {
          const selected = s.id === selectedId;
          const open = expanded.has(s.id);
          const listId = `sidebar-sets-${s.id}`;

          return (
            <li key={s.id}>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => select(s.id)}
                  aria-current={selected ? "true" : undefined}
                  className="min-w-0 flex-1 cursor-pointer truncate rounded-lg px-3 py-2 text-left font-semibold text-light-200 hover:bg-surface-200 hover:text-light-0 focus-visible:outline-2 focus-visible:outline-green-0 aria-[current]:text-green-0 motion-safe:transition-colors"
                >
                  {s.name}
                </button>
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

              {/* The subject's sets, as shortcuts straight into a session. */}
              <ul
                id={listId}
                hidden={!open}
                className="mt-1 mb-2 ml-4 border-l border-line-300 pl-2"
              >
                {s.sets.map((set) => (
                  <li key={set.id}>
                    <Link
                      to={`/study/${set.id}`}
                      className="flex items-baseline justify-between gap-3 rounded-md px-2 py-1.5 text-[14px] text-muted-100 hover:bg-surface-200 hover:text-green-0 focus-visible:outline-2 focus-visible:outline-green-0"
                    >
                      <span className="min-w-0 truncate">{set.title}</span>
                      <span className="flex-none font-mono text-[12px] text-muted-200">
                        {set.cards.length}
                        <span className="sr-only"> questions</span>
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
