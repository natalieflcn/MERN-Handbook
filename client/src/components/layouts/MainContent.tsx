import { Outlet, ScrollRestoration } from "react-router";
import NavigationProgress from "../ui/NavigationProgress";

function MainContent() {
  return (
    // flex-1 fills the space between nav and footer, so the footer stays at
    // the bottom of short pages.
    <main className="flex-1">
      <NavigationProgress />
      <Outlet />
      {/* New pages start at the top; Back and Forward return to where the
          page was scrolled. */}
      <ScrollRestoration />
    </main>
  );
}

export default MainContent;
