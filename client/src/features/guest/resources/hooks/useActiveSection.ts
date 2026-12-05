import { useEffect, useState } from "react";

// Watches the elements with the given ids and returns the id of the one
// currently at the top of the viewport (or null before any is reached).
//
// rootMargin shrinks the observed area to a band covering the top 30% of the
// screen: a section counts as "active" while it overlaps that band.
export function useActiveSection(ids: string[]) {
  const [activeId, setActiveId] = useState<string | null>(null);
  // Join so the effect only re-runs when the actual ids change, not on every
  // new array instance.
  const idsKey = ids.join(",");

  useEffect(() => {
    const sectionIds = idsKey.split(",");
    const visible = new Set<string>();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target.id);
          else visible.delete(entry.target.id);
        }
        // Several sections can overlap the band at once; pick the first in
        // page order. Keep the last active one while scrolling through a gap.
        const first = sectionIds.find((id) => visible.has(id));
        if (first) setActiveId(first);
      },
      { rootMargin: "0px 0px -70% 0px" },
    );

    for (const id of sectionIds) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [idsKey]);

  return activeId;
}
