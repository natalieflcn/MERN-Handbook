import type { RouteObject } from "react-router";
import { GuestOnly } from "./guards";
import Login from "../features/auth/pages/Login";
import HomePage from "../features/guest/home/page/HomePage";

// Children of "/" that guests AND students can see. The surrounding layout
// (MainLayout vs StudentLayout) is chosen by RootLayout.
const PublicRoutes: RouteObject[] = [
  { path: "study", element: <div>study</div> },
  { path: "resources", element: <div>resources</div> },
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
];

export default PublicRoutes;
