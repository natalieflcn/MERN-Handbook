import type { RouteObject } from "react-router";
import { DenyRole, GuestOnly } from "./guards";
import NotFoundPage from "./NotFoundPage";
import UnauthorizedPage from "./UnauthorizedPage";
import Login from "../features/auth/pages/Login";
import Signup from "../features/auth/pages/Signup";
import ForgotPassword from "../features/auth/pages/ForgotPassword";
import ResetPassword from "../features/auth/pages/ResetPassword";
import HomePage from "../features/guest/home/page/HomePage";
import Resources from "../features/guest/resources/page/Resources";
import { studyRoute } from "../features/study/studyRoute";

// Children of "/". The surrounding layout (Main, Student or Admin) is chosen
// by RootLayout.
const PublicRoutes: RouteObject[] = [
  // Guests and students only: admins are sent to /unauthorized.
  {
    element: <DenyRole role="admin" />,
    children: [studyRoute, { path: "resources", element: <Resources /> }],
  },

  // Open to every role, each with their own nav.
  { path: "unauthorized", element: <UnauthorizedPage /> },

  // Guest-only: logged-in users are redirected to their home page.
  {
    element: <GuestOnly />,
    children: [
      { index: true, element: <HomePage /> }, // "/" for guests
      { path: "login", element: <Login /> },
      { path: "signup", element: <Signup /> },
      { path: "forgot-password", element: <ForgotPassword /> },
      { path: "reset-password", element: <ResetPassword /> },
    ],
  },

  // 404 for any unknown URL outside /admin. Renders inside RootLayout, so
  // every role keeps their own nav.
  { path: "*", element: <NotFoundPage /> },
];

export default PublicRoutes;
