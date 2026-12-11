import type { ReactNode } from "react";
import MainNavBar from "../ui/navigation/MainNavBar";
import Footer from "./Footer";
import MainContent from "./MainContent";

// The guest layout. Shows the matched route, or `children` when used outside
// the routes' layouts (RequireRole's "Couldn't Load" on /admin).
function MainLayout({ children }: { children?: ReactNode }) {
  return (
    <>
      <MainNavBar />
      <MainContent>{children}</MainContent>
      <Footer />
    </>
  );
}

export default MainLayout;
