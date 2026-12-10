import { useEffect, useEffectEvent, useId, useState } from "react";
import { FiSearch } from "react-icons/fi";
import { input } from "../../features/auth/components/authStyles";

// How long typing has to pause before the list is searched (the same wait
// as the Users search).
export const SEARCH_DELAY_MS = 300;

interface SearchBoxProps {
  // The visible placeholder and the hidden label: "Search subjects".
  label: string;
  // Called with the trimmed text once typing pauses.
  onSearch: (query: string) => void;
  // The search the list shows now, for a list that keeps it outside the
  // box (in the URL). The box starts with it and follows it when it
  // changes from elsewhere (Back, or a link without ?q=). Leave it out and
  // the box starts empty and keeps its own text.
  query?: string;
  // Changes each time a navigation finishes (the location's key). Without
  // it, the box can't see a link that cancels a loading search: `query`
  // is the same before and after.
  landed?: string;
}

// A search box over a list. It keeps its own text and only searches once
// typing pauses, so each keystroke isn't a request. Spaces around the text
// don't count: "react " doesn't search again.
function SearchBox({ label, onSearch, query, landed }: SearchBoxProps) {
  const id = useId();
  const [text, setText] = useState(query ?? "");
  // The search the list shows, or is loading: the last one the box sent,
  // or a newer `query` from elsewhere. While a search loads, `query` is
  // still the one before it, so new text is compared with this instead.
  const [sent, setSent] = useState(query ?? "");

  // When a navigation finishes on a `query` the box didn't send, the box
  // follows it. When it's what the box sent, that search has just finished
  // loading; the text stays, since it may have been edited while waiting.
  const [seen, setSeen] = useState({ query, landed });
  if (query !== seen.query || landed !== seen.landed) {
    setSeen({ query, landed });
    if (query !== undefined && query !== sent) {
      setSent(query);
      if (query !== text.trim()) setText(query);
    }
  }

  // Always the latest onSearch, without restarting the wait when the page
  // re-renders and passes a new function.
  const search = useEffectEvent((next: string) => {
    setSent(next);
    onSearch(next);
  });

  useEffect(() => {
    const next = text.trim();
    if (next === sent) return;
    const timer = setTimeout(() => search(next), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [text, sent]);

  return (
    <div className="relative">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <FiSearch
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted-200"
      />
      <input
        id={id}
        type="search"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={label}
        autoComplete="off"
        className={`${input} w-64 pl-10`}
      />
    </div>
  );
}

export default SearchBox;
