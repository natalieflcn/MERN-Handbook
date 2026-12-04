import { Outlet } from "react-router";
import AdminNavBar from "./AdminNavBar";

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
