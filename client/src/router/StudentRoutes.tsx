import type { RouteObject } from "react-router";
import Page from "./Page";
import { RequireRole } from "./guards";
import RouteError from "./RouteError";
import { testRoute } from "../features/test/testRoute";
import Dashboard from "../features/dashboard/page/Dashboard";
import { dashboardLoader } from "../features/dashboard/loader";
import AccountSettings from "../features/account/page/AccountSettings";

// Children of "/" that only logged-in students can see.
// Study and resources are shared with guests, so they live in PublicRoutes.
const StudentRoutes: RouteObject[] = [
  {
    element: <RequireRole role="student" />,
    children: [
      {
        // Loaders run before RequireRole, so a guest's fails with a 401.
        // Showing the error in here, inside RequireRole, lets it send
        // them to /login instead.
        errorElement: <RouteError />,
        children: [
          {
            path: "dashboard",
            loader: dashboardLoader,
            element: (
              <Page title="Dashboard">
                <Dashboard />
              </Page>
            ),
          },
        ],
      },
      testRoute,
      {
        path: "account",
        element: (
          <Page title="Account Settings">
            <AccountSettings />
          </Page>
        ),
      },
    ],
  },
];

export default StudentRoutes;
