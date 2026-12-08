import type { RouteObject } from "react-router";
import SubjectLayout from "./page/SubjectLayout";
import Study from "./page/Study";
import SetOverview from "./page/SetOverview";
import StudySessionPage from "./page/StudySessionPage";
import { contentLoaders } from "./page/loaders";
import RouteError from "../../router/RouteError";
import Spinner from "../../components/ui/Spinner";

// Every Study URL. Used by PublicRoutes, and by the Study tests so they run
// against the real route tree.
//
//   /study                          first subject's sets   (SubjectLayout)
//   /study/:subjectId               that subject's sets    (SubjectLayout)
//   /study/:subjectId/:setId        the set's overview     (SubjectLayout)
//   /study/:subjectId/:setId/session  a study session      (no sidebar)
//
// A 404 on a sidebar page shows inside SubjectLayout; a 404 on the session
// page goes up to the app-wide RouteError (see AppRouter).
const { subjectLoader, setLoader } = contentLoaders("/study");

export const studyRoute: RouteObject = {
  path: "study",
  children: [
    {
      // Pathless: adds the sidebar layout, not a URL segment.
      element: <SubjectLayout basePath="/study" />,
      children: [
        {
          // Also pathless. Its errorElement catches the pages' 404s, so they
          // show in the layout's content column with the sidebar still
          // there. Same for HydrateFallback: on a fresh load, the sidebar
          // appears right away and the spinner sits where the page will be.
          errorElement: <RouteError contained />,
          HydrateFallback: Spinner,
          children: [
            // One route for /study and /study/:subjectId, so switching
            // subjects keeps the page mounted.
            { path: ":subjectId?", loader: subjectLoader, element: <Study /> },
            {
              path: ":subjectId/:setId",
              loader: setLoader,
              element: <SetOverview />,
            },
          ],
        },
      ],
    },
    {
      path: ":subjectId/:setId/session",
      loader: setLoader,
      element: <StudySessionPage />,
    },
  ],
};
