import NavBar from "./NavBar";
import type { NavItem } from "./types";

const navItems: NavItem[] = [
  { name: "Dashboard", link: "/dashboard" },
  { name: "Study", link: "/study" },
  { name: "Test", link: "/test" },
  { name: "Resources", link: "/resources" },
  { name: "Account", link: "/account" },
  { name: "Logout", link: "/logout" },
];

function StudentNavBar() {
  return <NavBar navItems={navItems} />;
}

export default StudentNavBar;
