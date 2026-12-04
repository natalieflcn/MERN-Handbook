import { Navigate } from "react-router";
import { useAuth } from "../../auth/useAuth";
import MainLayout from "./mainLayout/MainLayout";
import StudentLayout from "./studentLayout/StudentLayout";

// Layout for everything under "/": picks the shell based on auth status.

// Both layouts render the same <Outlet />, so shared pages (study, resources)

// keep one URL and only the surrounding navigation changes.
function RootLayout() {
  const { user } = useAuth();

  if (!user) return <MainLayout />;
  if (user.role === "student") return <StudentLayout />;
  return <Navigate to="/admin/dashboard" replace />; // admins live under /admin
}

export default RootLayout;
