import type { RouteObject } from "react-router";
import Page from "../../router/Page";
import SubjectLayout from "../study/page/SubjectLayout";
import RouteError from "../../router/RouteError";
import Spinner from "../../components/ui/Spinner";
import TestHome from "./page/TestHome";
import TestPicker from "./page/TestPicker";
import { shouldRevalidate, subjectsLoader } from "../study/page/loaders";
import TestSetup from "./page/TestSetup";
import TestSessionPage from "./page/TestSessionPage";
import { subjectLoader, testSessionLoader, testSetupLoader } from "./loaders";

// Every Test URL, mirroring Study's. Students only: StudentRoutes puts this
// behind RequireRole.
//
//   /test                              intro + every subject (SubjectLayout)
//   /test/:subjectSlug                   that subject's sets   (SubjectLayout)
//   /test/:subjectSlug/:setSlug            test setup            (SubjectLayout)
//   /test/:subjectSlug/:setSlug/session?timer=N   the test, then results
export const testRoute: RouteObject = {
  path: "test",
  children: [
    {
      loader: subjectsLoader,
      shouldRevalidate,
      element: <SubjectLayout basePath="/test" />,
      children: [
        {
          // 404s and the first-load spinner show beside the sidebar, as in
          // Study (see studyRoute).
          errorElement: <RouteError contained />,
          HydrateFallback: Spinner,
          children: [
            {
              index: true,
              element: (
                <Page title="Test">
                  <TestHome />
                </Page>
              ),
            },
            {
              path: ":subjectSlug",
              loader: subjectLoader,
              shouldRevalidate,
              element: (
                <Page title="Test">
                  <TestPicker />
                </Page>
              ),
            },
            {
              path: ":subjectSlug/:setSlug",
              loader: testSetupLoader,
              element: (
                <Page title="Test">
                  <TestSetup />
                </Page>
              ),
            },
          ],
        },
      ],
    },
    {
      path: ":subjectSlug/:setSlug/session",
      loader: testSessionLoader,
      element: (
        <Page title="Test Session">
          <TestSessionPage />
        </Page>
      ),
    },
  ],
};
