import { useId, type ReactNode } from "react";
import ListToolbar from "../../../components/ui/ListToolbar";
import type { SortOption } from "../../../components/ui/sortOptions";
import type { ListOptions } from "../../content/types";
import { plural } from "../../dashboard/plural";

interface ListSectionProps<Sort extends string> {
  // The heading: "Subjects", "Sets".
  title: string;
  // Whether the count shows under the heading. The sets lists hide it
  // (user's choice), because the subject header above them already gives
  // the number of sets. A hidden count is still read out on a search.
  showCount?: boolean;
  // "subject", "set": for the count and the empty text.
  noun: string;
  // "Search subjects": the search box's placeholder and hidden label.
  searchLabel: string;
  sortOptions: SortOption<Sort>[];
  // The search and sort from the URL (useListQuery), and how to change them.
  list: ListOptions<Sort>;
  onChange: (change: Partial<ListOptions<Sort>>) => void;
  // How many items the search found.
  count: number;
  // The list itself, shown when the search found something.
  children: ReactNode;
}

// A student list of subjects or sets: the heading with the count under it
// on the left, the search box and Sort menu on the right (level with the
// count), then the items. When nothing matches, a line says so instead.
function ListSection<Sort extends string>({
  title,
  showCount = true,
  noun,
  searchLabel,
  sortOptions,
  list,
  onChange,
  count,
  children,
}: ListSectionProps<Sort>) {
  const headingId = useId();
  // Read out when a search changes how many match.
  const countText = (
    <p
      aria-live="polite"
      className={
        showCount ? "mt-1 font-mono text-[13px] text-muted-200" : "sr-only"
      }
    >
      {plural(count, noun)}
    </p>
  );

  return (
    <section aria-labelledby={headingId} className="mt-8">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div>
          <h2
            id={headingId}
            className="font-display text-3xl font-semibold text-light-0"
          >
            {title}
          </h2>
          {countText}
        </div>

        <ListToolbar
          searchLabel={searchLabel}
          query={list.query}
          onSearch={(query) => onChange({ query })}
          sortOptions={sortOptions}
          sort={list.sort}
          direction={list.direction}
          onSort={({ sort, direction }) => onChange({ sort, direction })}
        />
      </div>

      {count > 0 ? (
        children
      ) : (
        <p className="mt-6 text-[15px] text-muted-100">
          {list.query
            ? `No ${noun}s match “${list.query}”.`
            : `There are no ${noun}s yet.`}
        </p>
      )}
    </section>
  );
}

export default ListSection;
