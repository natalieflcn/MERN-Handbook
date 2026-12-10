import { useEffect, useEffectEvent, useId, useRef, useState } from "react";
import { FiSearch } from "react-icons/fi";
import { input } from "../../../auth/components/authStyles";

// How long typing has to pause before the list is searched (the same wait
// as the Users search).
export const SEARCH_DELAY_MS = 300;

interface SearchBoxProps {
  // The visible placeholder and the hidden label: "Search subjects".
  label: string;
  // Called with the trimmed text once typing pauses.
  onSearch: (query: string) => void;
}

// A search box over an admin content list. It keeps its own text and only
// searches once typing pauses, so each keystroke isn't a request. Spaces
// around the text don't count: "react " doesn't search again.
function SearchBox({ label, onSearch }: SearchBoxProps) {
  const id = useId();
  const [text, setText] = useState("");
  // The last query sent, so a pause on the same text sends nothing.
  const sent = useRef("");

  // Always the latest onSearch, without restarting the wait when the page
  // re-renders and passes a new function.
  const search = useEffectEvent((query: string) => {
    sent.current = query;
    onSearch(query);
  });

  useEffect(() => {
    const query = text.trim();
    if (query === sent.current) return;
    const timer = setTimeout(() => search(query), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [text]);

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
