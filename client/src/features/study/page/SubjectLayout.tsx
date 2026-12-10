import { Outlet, useLocation, useParams } from "react-router";
import { SUBJECTS, findSubject } from "../data/mockStudyData";
import SubjectSidebar from "../components/SubjectSidebar";

// The sidebar on the left, the page on the right. Shared by the Study pages
// (/study, /study/:subjectId, the set overview) and the Test pages (/test,
// /test/:subjectId, test setup); `basePath` says which, so the sidebar's
// links stay in that section. Moving between those pages keeps this layout
// mounted, so the sidebar keeps which subjects are open.
//
// The section's own page (/study, /test) lists every subject, so nothing in
// the sidebar is highlighted there.
//
// If the URL names a subject or set that doesn't exist, the page's loader
// throws a 404, which shows in the content column (see studyRoute). The
// sidebar stays, so it checks the ids itself and only highlights what
// exists: an unknown subject highlights nothing; an unknown set in a real
// subject highlights just the subject.
function SubjectLayout({ basePath }: { basePath: "/study" | "/test" }) {
  const params = useParams();
  const subject = params.subjectId ? findSubject(params.subjectId) : undefined;
  const set = subject?.sets.find((s) => s.id === params.setId);
  const { pathname } = useLocation();

  return (
    // data-fit-screen (see index.css): on large screens this page fills the
    // space between nav bar and footer. The sidebar and the content column
    // each scroll on their own; the window doesn't move.
    <div
      data-fit-screen
      className="page-container grid gap-10 py-8 lg:min-h-0 lg:flex-1 lg:grid-cols-[260px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)]"
    >
      <SubjectSidebar
        basePath={basePath}
        subjects={SUBJECTS}
        selectedId={subject?.id}
        selectedSetId={set?.id}
      />

      {/* pr-4 keeps the content clear of the scrollbar. The key remounts
          this column on every new page, so each one starts scrolled to the
          top instead of keeping the last page's scroll position. */}
      <div
        key={pathname}
        className="min-w-0 scrollbar-subtle lg:overflow-y-auto lg:overscroll-contain lg:pr-4"
      >
        <Outlet />
      </div>
    </div>
  );
}

export default SubjectLayout;
