import { FiArrowUpRight } from "react-icons/fi";
import type { Resource } from "../data/resources";

interface ResourceCardProps {
  resource: Resource;
}

// One external link. The whole card is the <a>, so the click target is large.
function ResourceCard({ resource }: ResourceCardProps) {
  const { name, description, url, poster } = resource;

  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="group flex h-full flex-col rounded-2xl border border-line-200 bg-surface-100 p-5 transition-colors hover:border-green-edge hover:bg-surface-200 focus-visible:border-green-edge"
    >
      {poster && (
        <img
          src={poster}
          alt=""
          className="mb-4 aspect-video w-full rounded-lg object-cover"
        />
      )}
      <span className="flex items-start justify-between gap-3">
        <span className="font-display text-[17px] font-semibold text-light-0">
          {name}
        </span>
        <FiArrowUpRight
          aria-hidden="true"
          className="mt-0.5 size-5 flex-none text-muted-100 transition-colors group-hover:text-green-100"
        />
      </span>
      <span className="mt-2 text-[15px] text-muted-100">{description}</span>
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}

export default ResourceCard;
