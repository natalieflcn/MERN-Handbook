import { NavLink } from "react-router";
import type { NavBarProps, NavItem } from "../layouts/types";

function NavBar({ navItems }: NavBarProps) {
  return (
    <header className="flex justify-between py-5">
      <p>SWE Handbook</p>
      <nav className="flex items-center">
        <ul className="flex items-center gap-10">
          {navItems.map((li: NavItem) => (
            <li key={li.link}>
              <NavLink to={li.link} end>
                {li.name}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}

export default NavBar;
