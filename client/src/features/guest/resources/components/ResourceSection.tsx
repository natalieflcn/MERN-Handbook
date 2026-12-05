import type { ResourceCategory } from "../data/resources";
import ResourceCard from "./ResourceCard";

interface ResourceSectionProps {
  category: ResourceCategory;
}

// A titled group of resource cards. The id lets the page's jump menu scroll to
// it and observe it; tabIndex={-1} lets the menu move focus here (not reachable
// with Tab).
function ResourceSection({ category }: ResourceSectionProps) {
  const { id, title, description, Icon, items } = category;
  const headingId = `${id}-heading`;

  return (
    <section
      id={id}
      tabIndex={-1}
      aria-labelledby={headingId}
      className="scroll-mt-10 focus:outline-none"
    >
      <div className="flex items-center gap-3">
        <Icon aria-hidden="true" className="size-6 text-green-100" />
        <h2
          id={headingId}
          className="font-display text-[26px] font-semibold tracking-[-0.01em] text-light-0"
        >
          {title}
        </h2>
      </div>
      <p className="mt-2 text-muted-100">{description}</p>

      <ul className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(min(260px,100%),1fr))] gap-4">
        {items.map((resource) => (
          <li key={resource.url}>
            <ResourceCard resource={resource} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export default ResourceSection;
