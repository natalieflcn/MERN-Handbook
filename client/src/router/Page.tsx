import type { ReactNode } from "react";
import PageTitle from "../components/ui/PageTitle";

// A route's page plus its tab title. Used in the route lists, so every page
// name is there. When a loader or page throws, RouteError replaces all of
// this, so the error page's title is the only one left.
function Page({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <PageTitle name={title} />
      {children}
    </>
  );
}

export default Page;
