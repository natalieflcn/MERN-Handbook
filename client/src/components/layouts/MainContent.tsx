import type { ReactNode } from "react";
import { Outlet, ScrollRestoration } from "react-router";
import NavigationProgress from "../ui/NavigationProgress";

// The page between the nav and the footer: the matched route, or `children`
// if given.
function MainContent({ children }: { children?: ReactNode }) {
  return (
    // flex-1 fills the space between nav and footer, so the footer stays at
    // the bottom of short pages.
    <main className="flex-1">
      <NavigationProgress />
      {children ?? <Outlet />}
      {/* New pages start at the top; Back and Forward return to where the
          page was scrolled. */}
      <ScrollRestoration />
    </main>
  );
}

export default MainContent;
