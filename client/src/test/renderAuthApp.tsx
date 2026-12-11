import { render } from "@testing-library/react";
import { RouterProvider, createMemoryRouter } from "react-router";
import userEvent from "@testing-library/user-event";
import AuthProvider from "../features/auth/AuthProvider";
import type { User } from "../features/auth/AuthContext";
import { GuestOnly, RequireRole } from "../router/guards";
import Login from "../features/auth/pages/Login";
import Signup from "../features/auth/pages/Signup";
import ForgotPassword from "../features/auth/pages/ForgotPassword";
import ResetPassword from "../features/auth/pages/ResetPassword";
import Logout from "../features/auth/components/Logout";
import AccountSettings from "../features/account/page/AccountSettings";
import { startFakeApi } from "./fakeApi";

// The auth pages and Account Settings inside the real guards and the real
// AuthProvider, so logging in, redirects and logging out happen as in the
// app. Other pages are stand-in headings, to see where the user ends up.
export function renderAuthApp(route: string, user: User | null = null) {
  const router = createMemoryRouter(
    [
      { index: true, element: <h1>Home</h1> },
      { path: "study", element: <h1>Study</h1> },
      {
        element: <GuestOnly />,
        children: [
          { path: "login", element: <Login /> },
          { path: "signup", element: <Signup /> },
          { path: "forgot-password", element: <ForgotPassword /> },
          { path: "reset-password", element: <ResetPassword /> },
        ],
      },
      {
        element: <RequireRole role="student" />,
        children: [
          { path: "dashboard", element: <h1>Dashboard</h1> },
          { path: "test/react", element: <h1>React tests</h1> },
          { path: "account", element: <AccountSettings /> },
        ],
      },
      {
        path: "admin",
        element: <RequireRole role="admin" />,
        children: [
          { path: "dashboard", element: <h1>Admin dashboard</h1> },
          { path: "account", element: <AccountSettings /> },
        ],
      },
      { path: "logout", element: <Logout /> },
    ],
    { initialEntries: [route] },
  );

  startFakeApi(user);
  const userEvents = userEvent.setup();
  render(
    <AuthProvider initialUser={user}>
      <RouterProvider router={router} />
    </AuthProvider>,
  );
  return { user: userEvents, router };
}
