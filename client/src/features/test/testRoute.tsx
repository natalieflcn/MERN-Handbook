import type { RouteObject } from "react-router";
import SubjectLayout from "../study/page/SubjectLayout";
import RouteError from "../../router/RouteError";
import Spinner from "../../components/ui/Spinner";
import TestHome from "./page/TestHome";
import TestPicker from "./page/TestPicker";
import { subjectsLoader } from "../study/page/loaders";
import TestSetup from "./page/TestSetup";
import TestSessionPage from "./page/TestSessionPage";
import { subjectLoader, testSessionLoader, testSetupLoader } from "./loaders";

// Every Test URL, mirroring Study's. Students only: StudentRoutes puts this
// behind RequireRole.
//
//   /test                              intro + every subject (SubjectLayout)
//   /test/:subjectId                   that subject's sets   (SubjectLayout)
//   /test/:subjectId/:setId            test setup            (SubjectLayout)
//   /test/:subjectId/:setId/session?timer=N   the test, then results
export const testRoute: RouteObject = {
  path: "test",
  children: [
    {
      element: <SubjectLayout basePath="/test" />,
      children: [
        {
          // 404s and the first-load spinner show beside the sidebar, as in
          // Study (see studyRoute).
          errorElement: <RouteError contained />,
          HydrateFallback: Spinner,
          children: [
            { index: true, loader: subjectsLoader, element: <TestHome /> },
            {
              path: ":subjectId",
              loader: subjectLoader,
              element: <TestPicker />,
            },
            {
              path: ":subjectId/:setId",
              loader: testSetupLoader,
              element: <TestSetup />,
            },
          ],
        },
      ],
    },
    {
      path: ":subjectId/:setId/session",
      loader: testSessionLoader,
      element: <TestSessionPage />,
    },
  ],
};
