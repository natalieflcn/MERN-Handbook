import { createBrowserRouter } from "react-router";
import RootLayout from "../components/layouts/RootLayout";
import AdminLayout from "../components/layouts/AdminLayout";
import { RequireRole } from "./guards";
import PublicRoutes from "./PublicRoutes";
import StudentRoutes from "./StudentRoutes";
import AdminRoutes from "./AdminRoutes";
import Logout from "../features/auth/components/Logout";
import RouteError from "./RouteError";
import Spinner from "../components/ui/Spinner";

const AppRouter = createBrowserRouter([
  {
    // Guests see MainLayout, students see StudentLayout (see RootLayout).
    path: "/",
    element: <RootLayout />,
    children: [
      {
        // Pathless, so it adds no URL. A loader that throws (or a page that
        // crashes) shows RouteError here, inside RootLayout, so the nav stays.
        // HydrateFallback shows here while the first page's loader runs on a
        // fresh load (Study routes with a sidebar have their own, inside it).
        errorElement: <RouteError />,
        HydrateFallback: Spinner,
        children: [...PublicRoutes, ...StudentRoutes],
      },
    ],
  },
  {
    // Guard first, then the layout, so non-admins never see the admin shell.
    path: "/admin",
    element: <RequireRole role="admin" outsideLayout />,
    children: [
      {
        element: <AdminLayout />,
        // Pathless, like the one under "/": a loader's 404 (an unknown
        // subject or set) shows RouteError inside AdminLayout.
        children: [
          {
            errorElement: <RouteError />,
            HydrateFallback: Spinner,
            children: AdminRoutes,
          },
        ],
      },
    ],
  },
  // Outside every layout, so it works for students and admins alike.
  { path: "/logout", element: <Logout /> },
  // No top-level "*": each route group defines its own 404, so it renders
  // inside that group's layout (see PublicRoutes and AdminRoutes).
]);

export default AppRouter;
