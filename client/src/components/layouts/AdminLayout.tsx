import { Outlet } from "react-router";
import AdminNavBar from "../ui/navigation/AdminNavBar";

function AdminLayout() {
  return (
    <>
      <AdminNavBar />
      <main>
        <Outlet />
      </main>
    </>
  );
}

export default AdminLayout;
