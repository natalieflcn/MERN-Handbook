import ListToolbar from "../../../../components/ui/ListToolbar";
import {
  SORT_OPTIONS,
  type UsersQuery,
  type UsersRole,
  type UsersSort,
} from "../listParams";

interface UsersToolbarProps {
  options: UsersQuery;
  // Puts new options in the URL, made from the latest ones (see
  // useUrlOptions).
  onChange: (update: (latest: UsersQuery) => UsersQuery) => void;
}

const toggleButton =
  "min-h-10 cursor-pointer rounded-[8px] px-4 text-[14px] font-semibold text-muted-100 hover:text-light-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-0 aria-pressed:bg-green-tint aria-pressed:text-green-0 motion-safe:transition-colors";

// Above the Users table: Students | Admins on the left; the name search
// and the Sort menu on the right.
function UsersToolbar({ options, onChange }: UsersToolbarProps) {
  // Switching lists keeps the search. A sort the other list doesn't have
  // (score, cards) goes back to newest joined.
  function showRole(role: UsersRole) {
    if (role === options.role) return;
    onChange(({ query, sort, direction }) =>
      sort === "joined" || sort === "name"
        ? { role, query, sort, direction }
        : { role, query, sort: "joined", direction: "desc" },
    );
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

      <ListToolbar<UsersSort>
        searchLabel="Search by name"
        query={options.query}
        onSearch={(query) => onChange((latest) => ({ ...latest, query }))}
        sortOptions={SORT_OPTIONS[options.role]}
        sort={options.sort}
        direction={options.direction}
        // The menu only offers this role's sorts, which TypeScript can't
        // see, hence the cast.
        onSort={({ sort, direction }) =>
          onChange((latest) => ({ ...latest, sort, direction }) as UsersQuery)
        }
      />
    </div>
  );
}

export default UsersToolbar;
