import { useEffect, useEffectEvent, useId, useRef, useState } from "react";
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
}

// A search box over a list. It keeps its own text and only searches once
// typing pauses, so each keystroke isn't a request. Spaces around the text
// don't count: "react " doesn't search again.
function SearchBox({ label, onSearch, query }: SearchBoxProps) {
  const id = useId();
  const [text, setText] = useState(query ?? "");
  // The last query sent, so a pause on the same text sends nothing.
  const sent = useRef(query ?? "");

  // When `query` changes without the box, the box follows it. A search the
  // box itself sent already matches its text, so typing isn't interrupted.
  const [seenQuery, setSeenQuery] = useState(query);
  if (query !== seenQuery) {
    setSeenQuery(query);
    if (query !== undefined && query !== text.trim()) setText(query);
  }

  // Always the latest onSearch, without restarting the wait when the page
  // re-renders and passes a new function.
  const search = useEffectEvent((next: string) => {
    sent.current = next;
    onSearch(next);
  });

  useEffect(() => {
    const next = text.trim();
    // With a `query`, the list already shows it; otherwise compare with
    // the last search sent.
    if (next === (query ?? sent.current)) return;
    const timer = setTimeout(() => search(next), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [text, query]);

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
