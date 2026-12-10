import { useId } from "react";
import { FiChevronDown } from "react-icons/fi";
import { input } from "../../../auth/components/authStyles";
import type { SortDirection } from "../../../content/types";
import { sortValue, type SortOption } from "../sortOptions";
import SearchBox from "./SearchBox";

interface ListToolbarProps<Sort extends string> {
  // "Search subjects": the search box's placeholder and hidden label.
  searchLabel: string;
  onSearch: (query: string) => void;
  sortOptions: SortOption<Sort>[];
  // The sort picked last (the menu shows it at once, while it loads).
  sort: Sort;
  direction: SortDirection;
  onSort: (option: SortOption<Sort>) => void;
}

// Above a Subjects or Sets list, on the right like the Users toolbar: a
// search box, then the Sort menu. Both are page state, so they reset when
// the page is left.
function ListToolbar<Sort extends string>({
  searchLabel,
  onSearch,
  sortOptions,
  sort,
  direction,
  onSort,
}: ListToolbarProps<Sort>) {
  const sortId = useId();

  function pick(value: string) {
    const picked = sortOptions.find(
      (o) => sortValue(o.sort, o.direction) === value,
    );
    if (picked) onSort(picked);
  }

  return (
    <div className="flex flex-wrap items-center justify-end gap-3">
      <SearchBox label={searchLabel} onSearch={onSearch} />

      <div className="relative">
        <label htmlFor={sortId} className="sr-only">
          Sort by
        </label>
        <select
          id={sortId}
          value={sortValue(sort, direction)}
          onChange={(e) => pick(e.target.value)}
          className={`${input} w-52 cursor-pointer appearance-none pr-10`}
        >
          {sortOptions.map((o) => (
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
  );
}

export default ListToolbar;
