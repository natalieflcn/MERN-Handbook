import type { RouteObject } from "react-router";
import Page from "../../router/Page";
import SubjectLayout from "./page/SubjectLayout";
import StudyHome from "./page/StudyHome";
import Study from "./page/Study";
import SetOverview from "./page/SetOverview";
import StudySessionPage from "./page/StudySessionPage";
import { contentLoaders, subjectsLoader } from "./page/loaders";
import RouteError from "../../router/RouteError";
import Spinner from "../../components/ui/Spinner";

// Every Study URL. Used by PublicRoutes, and by the Study tests so they run
// against the real route tree.
//
//   /study                          intro + every subject  (SubjectLayout)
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
            {
              index: true,
              loader: subjectsLoader,
              element: (
                <Page title="Study">
                  <StudyHome />
                </Page>
              ),
            },
            {
              path: ":subjectId",
              loader: subjectLoader,
              element: (
                <Page title="Study">
                  <Study />
                </Page>
              ),
            },
            {
              path: ":subjectId/:setId",
              loader: setLoader,
              element: (
                <Page title="Study">
                  <SetOverview />
                </Page>
              ),
            },
          ],
        },
      ],
    },
    {
      path: ":subjectId/:setId/session",
      loader: setLoader,
      element: (
        <Page title="Study Session">
          <StudySessionPage />
        </Page>
      ),
    },
  ],
};
