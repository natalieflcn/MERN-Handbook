import NavBar from "../../ui/NavBar";
import type { NavItem } from "../types";

const navItems: NavItem[] = [
  { name: "Dashboard", link: "/dashboard" },
  { name: "Study", link: "/study" },
  { name: "Test", link: "/test" },
  { name: "Resources", link: "/resources" },
  { name: "Logout", link: "/logout" },
];

function StudentNavBar() {
  return <NavBar navItems={navItems} />;
}

export default StudentNavBar;
