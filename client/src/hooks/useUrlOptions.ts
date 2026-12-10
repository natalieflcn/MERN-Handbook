import { useState } from "react";
import { useLocation, useSearchParams } from "react-router";

// A list's options (search, sort…) kept in the URL: the options it names,
// and a function that changes them. `parse` reads them from the URL and
// `write` turns them back into one. Each change replaces the history entry
// instead of adding one, so Back leaves the list, and leaves the page
// scrolled where it is.
//
// On a page with a loader, the URL only changes once the loader finishes.
// So a change is a function of the latest options, which may still be
// loading: change((latest) => ({ ...latest, sort: "name" })). That way a
// sort picked while a search loads is added to that search instead of
// undoing it.
export function useUrlOptions<T>(
  parse: (params: URLSearchParams) => T,
  write: (options: T) => URLSearchParams,
): [T, (update: (latest: T) => T) => void] {
  const [searchParams, setSearchParams] = useSearchParams();
  // Every navigation that lands gives the location a new key, so options
  // picked under the current key are still loading.
  const { key } = useLocation();
  const [picked, setPicked] = useState<{ options: T; key: string } | null>(
    null,
  );

  const options = parse(searchParams);

  function change(update: (latest: T) => T) {
    const latest = picked && picked.key === key ? picked.options : options;
    const next = update(latest);
    setPicked({ options: next, key });
    setSearchParams(write(next), { replace: true, preventScrollReset: true });
  }

  return [options, change];
}
