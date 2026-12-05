import { createBrowserRouter } from "react-router";
import RootLayout from "../components/layouts/RootLayout";
import AdminLayout from "../components/layouts/AdminLayout";
import { RequireRole } from "./guards";
import PublicRoutes from "./PublicRoutes";
import StudentRoutes from "./StudentRoutes";
import AdminRoutes from "./AdminRoutes";
import Logout from "../features/auth/components/Logout";

const AppRouter = createBrowserRouter([
  {
    // Guests see MainLayout, students see StudentLayout (see RootLayout).
    path: "/",
    element: <RootLayout />,
    children: [...PublicRoutes, ...StudentRoutes],
  },
  {
    // Guard first, then the layout, so non-admins never see the admin shell.
    path: "/admin",
    element: <RequireRole role="admin" />,
    children: [{ element: <AdminLayout />, children: AdminRoutes }],
  },
  // Outside every layout, so it works for students and admins alike.
  { path: "/logout", element: <Logout /> },
  // No top-level "*": each route group defines its own 404, so it renders
  // inside that group's layout (see PublicRoutes and AdminRoutes).
]);

export default AppRouter;
