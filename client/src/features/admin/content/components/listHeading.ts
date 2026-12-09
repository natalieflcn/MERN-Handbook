import { createContext, useContext } from "react";

// The id of the ListPanel's h2, so a table inside it can be named by the
// visible heading ("All Subjects", "Sets") with aria-labelledby.
export const ListHeadingContext = createContext<string | undefined>(undefined);

export function useListHeadingId() {
  return useContext(ListHeadingContext);
}
