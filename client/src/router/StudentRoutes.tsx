import type { RouteObject } from "react-router";
import { RequireRole } from "./guards";

// Children of "/" that only logged-in students can see.
// Study and resources are shared with guests, so they live in PublicRoutes.
const StudentRoutes: RouteObject[] = [
  {
    element: <RequireRole role="student" />,
    children: [
      { path: "dashboard", element: <div>dashboard</div> },
      { path: "test", element: <div>test</div> },
    ],
  },
];

export default StudentRoutes;
