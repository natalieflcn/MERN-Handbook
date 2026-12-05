import { Outlet } from "react-router";

function MainContent() {
  return (
    // flex-1 fills the space between nav and footer, so the footer stays at
    // the bottom of short pages.
    <main className="flex-1">
      <Outlet />
    </main>
  );
}

export default MainContent;
