import ResourceSection from "../components/ResourceSection";
import { RESOURCE_CATEGORIES } from "../data/resources";
import { useActiveSection } from "../hooks/useActiveSection";

const CATEGORY_IDS = RESOURCE_CATEGORIES.map(({ id }) => id);

// Scrolls to a section without changing the URL (no #hash). scrollIntoView
// respects the section's scroll-margin (scroll-mt-*). Focus moves to the
// section too, so keyboard and screen reader users land where they jumped.
function scrollToSection(id: string) {
  const section = document.getElementById(id);
  if (!section) return;

  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  section.scrollIntoView({
    behavior: reduceMotion ? "auto" : "smooth",
    block: "start",
  });
  section.focus({ preventScroll: true });
}

// Links to documentation, tutorials, courses, interview prep, job boards and
// more. All content lives in data/resources.ts; this page only lays it out.
function Resources() {
  const activeId = useActiveSection(CATEGORY_IDS);

  return (
    <div className="page-container py-20">
      <header className="max-w-[640px]">
        <h1 className="font-display text-[40px] leading-[1.1] font-semibold tracking-[-0.02em] text-light-0">
          Resources
        </h1>
        <p className="mt-4 text-muted-100">
          A curated list of references, job boards, and more tools we recommend,
          so you can sharpen your skills and strengthen your answers for the
          next interview.
        </p>
      </header>

      <nav aria-label="Resource categories" className="mt-8">
        <ul className="flex flex-wrap justify-center gap-3 ">
          {RESOURCE_CATEGORIES.map(({ id, title }) => (
            <li key={id}>
              <button
                type="button"
                onClick={() => scrollToSection(id)}
                aria-current={activeId === id ? "true" : undefined}
                className="inline-block cursor-pointer rounded-full border border-line-200 bg-surface-100 px-3.5 py-1.5 text-[14px] text-light-200 transition-colors hover:border-green-edge hover:text-green-0 aria-[current]:border-green-edge aria-[current]:bg-green-tint aria-[current]:text-green-0"
              >
                {title}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-16 flex flex-col gap-16">
        {RESOURCE_CATEGORIES.map((category) => (
          <ResourceSection key={category.id} category={category} />
        ))}
      </div>
    </div>
  );
}

export default Resources;
