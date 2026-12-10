import type { RouteObject } from "react-router";
import Page from "./Page";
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
    children: [
      studyRoute,
      {
        path: "resources",
        element: (
          <Page title="Resources">
            <Resources />
          </Page>
        ),
      },
    ],
  },

  // Open to every role, each with their own nav.
  { path: "unauthorized", element: <UnauthorizedPage /> },

  // Guest-only: logged-in users are redirected to their home page.
  {
    element: <GuestOnly />,
    children: [
      {
        index: true,
        element: (
          <Page title="Home">
            <HomePage />
          </Page>
        ),
      }, // "/" for guests
      {
        path: "login",
        element: (
          <Page title="Login">
            <Login />
          </Page>
        ),
      },
      {
        path: "signup",
        element: (
          <Page title="Sign Up">
            <Signup />
          </Page>
        ),
      },
      {
        path: "forgot-password",
        element: (
          <Page title="Forgot Password">
            <ForgotPassword />
          </Page>
        ),
      },
      {
        path: "reset-password",
        element: (
          <Page title="Reset Password">
            <ResetPassword />
          </Page>
        ),
      },
    ],
  },

  // 404 for any unknown URL outside /admin. Renders inside RootLayout, so
  // every role keeps their own nav.
  { path: "*", element: <NotFoundPage /> },
];

export default PublicRoutes;
