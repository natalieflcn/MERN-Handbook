import NavBar from "../../ui/NavBar";
import type { NavItem } from "../types";

const navItems: NavItem[] = [
  { name: "Dashboard", link: "/admin/dashboard" },
  { name: "Sets", link: "/admin/sets" },
  { name: "Users", link: "/admin/users" },
  { name: "Logout", link: "/logout" },
];

function AdminNavBar() {
  return <NavBar navItems={navItems} />;
}

export default AdminNavBar;
