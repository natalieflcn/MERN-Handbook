import type { RouteObject } from "react-router";
import Page from "../../router/Page";
import SubjectLayout from "./page/SubjectLayout";
import StudyHome from "./page/StudyHome";
import Study from "./page/Study";
import SetOverview from "./page/SetOverview";
import StudySessionPage from "./page/StudySessionPage";
import {
  contentLoaders,
  shouldRevalidate,
  subjectsLoader,
} from "./page/loaders";
import RouteError from "../../router/RouteError";
import Spinner from "../../components/ui/Spinner";

// Every Study URL. Used by PublicRoutes, and by the Study tests so they run
// against the real route tree.
//
//   /study                          intro + every subject  (SubjectLayout)
//   /study/:subjectSlug               that subject's sets    (SubjectLayout)
//   /study/:subjectSlug/:setSlug        the set's overview     (SubjectLayout)
//   /study/:subjectSlug/:setSlug/session  a study session      (no sidebar)
//
// A 404 on a sidebar page shows inside SubjectLayout; a 404 on the session
// page goes up to the app-wide RouteError (see AppRouter).
const { subjectLoader, setOverviewLoader, sessionLoader } =
  contentLoaders("/study");

export const studyRoute: RouteObject = {
  path: "study",
  children: [
    {
      // Pathless: adds the sidebar layout, not a URL segment.
      loader: subjectsLoader,
      shouldRevalidate,
      element: <SubjectLayout basePath="/study" />,
      children: [
        {
          // Also pathless. Its errorElement catches the pages' 404s, so they
          // show in the layout's content column with the sidebar still
          // there. Same for HydrateFallback, on a fresh load.
          errorElement: <RouteError contained />,
          HydrateFallback: Spinner,
          children: [
            {
              index: true,
              element: (
                <Page title="Study">
                  <StudyHome />
                </Page>
              ),
            },
            {
              path: ":subjectSlug",
              loader: subjectLoader,
              shouldRevalidate,
              element: (
                <Page title="Study">
                  <Study />
                </Page>
              ),
            },
            {
              path: ":subjectSlug/:setSlug",
              loader: setOverviewLoader,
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
      path: ":subjectSlug/:setSlug/session",
      loader: sessionLoader,
      element: (
        <Page title="Study Session">
          <StudySessionPage />
        </Page>
      ),
    },
  ],
};
