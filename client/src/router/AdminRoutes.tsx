import { Navigate, type RouteObject } from "react-router";
import AccountSettings from "../features/account/page/AccountSettings";

// Children of "/admin". The admin role check wraps these in AppRouter.
const AdminRoutes: RouteObject[] = [
  { index: true, element: <Navigate to="dashboard" replace /> },
  { path: "dashboard", element: <div>dashboard</div> },
  { path: "sets", element: <div>sets</div> },
  { path: "users", element: <div>users</div> },
  { path: "account", element: <AccountSettings /> },
  // 404 for unknown /admin/* URLs, rendered inside AdminLayout.
  { path: "*", element: <div>404: page not found</div> },
];

export default AdminRoutes;
