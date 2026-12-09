import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate, type To } from "react-router";

// Navigation state the content pages pass each other. Not in the URL.
export interface ContentNavState {
  // A one-line confirmation for the page navigated to: "Subject created."
  notice?: string;
  // The page of cards to open on (after editing a card on page 3).
  page?: number;
}

// How long a notice stays: it fades over the last part of this (the
// animate-fade-out-late animation, also 3 seconds), then its text is
// cleared.
export const NOTICE_MS = 3000;

// A notice on screen. The id changes with every notice, even one with the
// same text ("Deleted card 3." twice in a row), so the fade starts over.
export interface Notice {
  message: string;
  id: number;
}

// The confirmation a page shows under its title: whatever the page before
// it sent ("Changes saved."), or one this page sets itself after deleting
// a row ("Deleted Closures."). Each one goes away after NOTICE_MS, and a
// new one restarts the time.
export function useNotice() {
  const state = useLocation().state as ContentNavState | null;
  const [notice, setNotice] = useState<Notice | null>(() =>
    state?.notice ? { message: state.notice, id: 0 } : null,
  );

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), NOTICE_MS);
    // A new notice (or leaving the page) cancels the old timer.
    return () => clearTimeout(timer);
  }, [notice]);

  const showNotice = useCallback((message: string) => {
    setNotice((prev) => ({ message, id: (prev?.id ?? 0) + 1 }));
  }, []);

  return [notice, showNotice] as const;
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
