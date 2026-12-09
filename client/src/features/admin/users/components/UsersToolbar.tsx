import { useEffect, useId, useState } from "react";
import { FiChevronDown, FiSearch } from "react-icons/fi";
import { input } from "../../../auth/components/authStyles";
import {
  SORT_OPTIONS,
  sortValue,
  type UsersQuery,
  type UsersRole,
} from "../listParams";

// How long typing has to pause before the list is searched.
export const SEARCH_DELAY_MS = 300;

interface UsersToolbarProps {
  options: UsersQuery;
  // Puts the new options in the URL.
  onChange: (next: UsersQuery) => void;
}

const toggleButton =
  "min-h-10 cursor-pointer rounded-[8px] px-4 text-[14px] font-semibold text-muted-100 hover:text-light-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-0 aria-pressed:bg-green-tint aria-pressed:text-green-0 motion-safe:transition-colors";

// Above the Users table: Students | Admins on the left; the name search
// and the Sort menu on the right.
function UsersToolbar({ options, onChange }: UsersToolbarProps) {
  const searchId = useId();
  const sortId = useId();

  // The search box's own text, sent to the URL once typing pauses.
  const [text, setText] = useState(options.query);

  // When the URL's search changes without the box (the nav's Users link
  // drops ?q=maya), the box follows it. Otherwise the effect below would
  // see the box and URL differ and put the old search back. A search the
  // box itself sent already matches it, so typing is never interrupted.
  const [urlQuery, setUrlQuery] = useState(options.query);
  if (options.query !== urlQuery) {
    setUrlQuery(options.query);
    if (options.query.trim() !== text.trim()) setText(options.query);
  }

  useEffect(() => {
    if (text.trim() === options.query.trim()) return;
    const timer = setTimeout(
      () => onChange({ ...options, query: text }),
      SEARCH_DELAY_MS,
    );
    return () => clearTimeout(timer);
  }, [text, options, onChange]);

  // Switching lists keeps the search. A sort the other list doesn't have
  // (score, cards) goes back to newest joined.
  function showRole(role: UsersRole) {
    if (role === options.role) return;
    const { sort, direction } = options;
    if (sort === "joined" || sort === "name") {
      onChange({ role, query: text, sort, direction });
    } else {
      onChange({ role, query: text, sort: "joined", direction: "desc" });
    }
  }

  // `value` is a menu value, "name:asc".
  function sortBy(value: string) {
    if (options.role === "admins") {
      const picked = SORT_OPTIONS.admins.find(
        (o) => sortValue(o.sort, o.direction) === value,
      );
      if (picked) onChange({ ...options, ...picked, query: text });
    } else {
      const picked = SORT_OPTIONS.students.find(
        (o) => sortValue(o.sort, o.direction) === value,
      );
      if (picked) onChange({ ...options, ...picked, query: text });
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div
        role="group"
        aria-label="Show"
        className="flex gap-1 rounded-[12px] border border-line-200 bg-surface-100 p-1"
      >
        {(["students", "admins"] as const).map((role) => (
          <button
            key={role}
            type="button"
            aria-pressed={options.role === role}
            onClick={() => showRole(role)}
            className={toggleButton}
          >
            {role === "students" ? "Students" : "Admins"}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <label htmlFor={searchId} className="sr-only">
            Search by name
          </label>
          <FiSearch
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted-200"
          />
          <input
            id={searchId}
            type="search"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Search by name"
            autoComplete="off"
            className={`${input} w-64 pl-10`}
          />
        </div>

        <div className="relative">
          <label htmlFor={sortId} className="sr-only">
            Sort by
          </label>
          <select
            id={sortId}
            value={sortValue(options.sort, options.direction)}
            onChange={(e) => sortBy(e.target.value)}
            className={`${input} w-52 cursor-pointer appearance-none pr-10`}
          >
            {SORT_OPTIONS[options.role].map((o) => (
              <option
                key={sortValue(o.sort, o.direction)}
                value={sortValue(o.sort, o.direction)}
              >
                Sort: {o.label}
              </option>
            ))}
          </select>
          <FiChevronDown
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-muted-200"
          />
        </div>
      </div>
    </div>
  );
}

export default UsersToolbar;
