import NavBar from "./NavBar";
import type { NavItem } from "./types";

const navItems: NavItem[] = [
  { name: "Dashboard", link: "/study" },
  { name: "Sets", link: "/admin/sets" },
  { name: "Users", link: "/admin/users" },
  { name: "Account", link: "/admin/account" },
  { name: "Logout", link: "/logout" },
];

function AdminNavBar() {
  return <NavBar navItems={navItems} />;
}

export default AdminNavBar;
