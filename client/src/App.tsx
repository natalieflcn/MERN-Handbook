import { RouterProvider } from "react-router";
import AuthProvider from "./features/auth/AuthProvider";
import AppRouter from "./router/AppRouter";

// AuthProvider wraps the router so every route, layout and guard can call useAuth().
function App() {
  return (
    <AuthProvider>
      <RouterProvider router={AppRouter} />
    </AuthProvider>
  );
}

export default App;
