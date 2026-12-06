import type { RouteObject } from "react-router";
import { DenyRole, GuestOnly } from "./guards";
import Login from "../features/auth/pages/Login";
import HomePage from "../features/guest/home/page/HomePage";
import Resources from "../features/guest/resources/page/Resources";
import Study from "../features/study/page/Study";
import StudySessionPage from "../features/study/page/StudySessionPage";

// Children of "/". The surrounding layout (Main, Student or Admin) is chosen
// by RootLayout.
const PublicRoutes: RouteObject[] = [
  // Guests and students only: admins are sent to /unauthorized.
  {
    element: <DenyRole role="admin" />,
    children: [
      { path: "study", element: <Study /> },
      { path: "study/:setId", element: <StudySessionPage /> },
      { path: "resources", element: <Resources /> },
    ],
  },

  // Open to every role, each with their own nav.
  { path: "unauthorized", element: <div>unauthorized</div> },

  // Guest-only: logged-in users are redirected to their home page.
  {
    element: <GuestOnly />,
    children: [
      { index: true, element: <HomePage /> }, // "/" for guests
      { path: "login", element: <Login /> },
      { path: "signup", element: <div>signup</div> },
      { path: "forgot-password", element: <div>forgot-password</div> },
      { path: "reset-password", element: <div>reset-password</div> },
    ],
  },

  // 404 for any unknown URL outside /admin. Renders inside RootLayout, so
  // every role keeps their own nav.
  { path: "*", element: <div>404: page not found</div> },
];

export default PublicRoutes;
