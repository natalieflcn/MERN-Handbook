import NavBar from "../../ui/NavBar";
import type { NavItem } from "../types";

const navItems: NavItem[] = [
  { name: "Home", link: "/" },
  { name: "Study", link: "/study" },
  { name: "Resources", link: "/resources" },
  { name: "Login", link: "/login" },
];

function MainNavBar() {
  return <NavBar navItems={navItems} />;
}

export default MainNavBar;
