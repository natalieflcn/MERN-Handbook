import { useAuth } from "../../features/auth/useAuth";
import AdminLayout from "./AdminLayout";
import MainLayout from "./MainLayout";
import StudentLayout from "./StudentLayout";

// Layout for everything under "/": picks the shell based on auth status.
// All layouts render the same <Outlet />, so shared pages keep one URL and
// only the surrounding navigation changes.
//
// This layout never redirects. Who may see each page is decided by the guards
// on the routes themselves (RequireRole, DenyRole, GuestOnly), so an admin on
// /study or /test reaches /unauthorized with the admin nav.
function RootLayout() {
  const { user } = useAuth();

  if (!user) return <MainLayout />;
  if (user.role === "admin") return <AdminLayout />;
  return <StudentLayout />;
}

export default RootLayout;
