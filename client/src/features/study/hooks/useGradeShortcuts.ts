import { useEffect } from "react";
import type { Grade } from "../leitner/leitner";

// Lets keys 1–4 grade the current card while `enabled` (once the answer has
// been seen), so keyboard users don't have to tab across to the grade panel.
// Ignores held-down keys, shortcuts with modifier keys, and typing in fields.
export function useGradeShortcuts(
  enabled: boolean,
  onGrade: (grade: Grade) => void,
) {
  useEffect(() => {
    if (!enabled) return;

    function onKeyDown(e: KeyboardEvent) {
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
      // The target is usually an element, but can be the window or document
      // itself, which have no closest(); check before calling it.
      const target = e.target;
      if (
        target instanceof Element &&
        target.closest("input, textarea, select, [contenteditable]")
      ) {
        return;
      }
      if (e.key === "1" || e.key === "2" || e.key === "3" || e.key === "4") {
        e.preventDefault();
        onGrade(Number(e.key) as Grade);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enabled, onGrade]);
}
