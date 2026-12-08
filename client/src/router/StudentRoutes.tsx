import type { RouteObject } from "react-router";
import { RequireRole } from "./guards";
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
      { path: "dashboard", loader: dashboardLoader, element: <Dashboard /> },
      testRoute,
      { path: "account", element: <AccountSettings /> },
    ],
  },
];

export default StudentRoutes;
