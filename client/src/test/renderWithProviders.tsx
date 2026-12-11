import { render } from "@testing-library/react";
import {
  RouterProvider,
  createMemoryRouter,
  type InitialEntry,
  type RouteObject,
} from "react-router";
import { AuthContext, type User } from "../features/auth/AuthContext";
import RouteError from "../router/RouteError";

interface Options {
  // null = guest (the default).
  user?: User | null;
  // Where the in-memory router starts, e.g. "/study/javascript".
  route?: InitialEntry;
}

export const STUDENT: User = {
  id: "u1",
  name: "Test Student",
  email: "student@example.com",
  role: "student",
  joinedAt: new Date(2026, 10, 2).getTime(),
};

// Renders the given routes inside an in-memory data router (so loaders run)
// and a fixed auth value, so tests choose guest or student directly instead
// of depending on AuthProvider's hand-edited currentUser. Like the app, the
// routes sit under RouteError, so a loader's 404 shows the real error page.
//
// Async: loaders run before the first page can render, so this waits for
// them. Tests `await renderRoutes(...)`, then query the page as usual.
export async function renderRoutes(
  routes: RouteObject[],
  { user = null, route = "/" }: Options = {},
) {
  const router = createMemoryRouter(
    [{ errorElement: <RouteError />, children: routes }],
    { initialEntries: [route] },
  );

  if (!router.state.initialized) {
    await new Promise<void>((resolve) => {
      const unsubscribe = router.subscribe((state) => {
        if (state.initialized) {
          unsubscribe();
          resolve();
        }
      });
    });
  }

  return render(
    <AuthContext.Provider
      value={{
        user,
        unreachable: false,
        checkAgain: async () => {},
        login: () => {},
        logout: () => {},
        updateUser: () => {},
      }}
    >
      <RouterProvider router={router} />
    </AuthContext.Provider>,
  );
}
