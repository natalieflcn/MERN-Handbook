import { useState } from "react";
import { useLocation, useNavigate, type To } from "react-router";

// Navigation state the content pages pass each other. Not in the URL.
export interface ContentNavState {
  // A one-line confirmation for the page navigated to: "Subject created."
  notice?: string;
  // The page of cards to open on (after editing a card on page 3).
  page?: number;
}

// The confirmation a page shows under its title: whatever the page before
// it sent ("Changes saved."), or one this page sets itself after deleting
// a row ("Deleted Closures.").
export function useNotice() {
  const state = useLocation().state as ContentNavState | null;
  return useState<string | null>(state?.notice ?? null);
}

// navigate() with a notice for the next page.
export function useNavigateWithNotice() {
  const navigate = useNavigate();
  return (
    to: To,
    notice: string,
    extra: Omit<ContentNavState, "notice"> = {},
  ) => navigate(to, { state: { notice, ...extra } satisfies ContentNavState });
}
