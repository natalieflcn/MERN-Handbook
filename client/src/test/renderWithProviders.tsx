import type { ReactNode } from "react";
import { render } from "@testing-library/react";
import { MemoryRouter, Route, Routes, type InitialEntry } from "react-router";
import { AuthContext, type User } from "../auth/AuthContext";

interface Options {
  // null = guest (the default).
  user?: User | null;
  // Where the in-memory router starts, e.g. "/study/js-scope".
  route?: InitialEntry;
}

export const STUDENT: User = { id: "u1", name: "Test Student", role: "student" };

// Renders the given routes inside an in-memory router and a fixed auth value,
// so tests choose guest or student directly instead of depending on
// AuthProvider's hand-edited currentUser.
export function renderRoutes(
  routes: { path: string; element: ReactNode }[],
  { user = null, route = "/" }: Options = {},
) {
  return render(
    <AuthContext.Provider value={{ user, login: () => {}, logout: () => {} }}>
      <MemoryRouter initialEntries={[route]}>
        <Routes>
          {routes.map((r) => (
            <Route key={r.path} path={r.path} element={r.element} />
          ))}
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}
