import { Link, NavLink } from "react-router";
import logo from "../../../assets/SWEHandbook.svg";
import type { NavBarProps, NavItem } from "./types";

const linkBase =
  "block rounded-lg px-3.5 py-2.5 text-[15px] font-medium motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-0";

function NavBar({ navItems }: NavBarProps) {
  return (
    <header className="border-b border-line-100">
      <div className="page-container flex flex-wrap items-center justify-between gap-4 py-4">
        <Link
          to="/"
          className="flex items-center gap-2.5 font-display text-xl font-bold text-light-0"
        >
          <img src={logo} alt="" className="size-9" />
          SWE Handbook
        </Link>
        <nav aria-label="Main">
          <ul className="flex flex-wrap items-center gap-1">
            {navItems.map((li: NavItem) => (
              <li key={li.link}>
                <NavLink
                  to={li.link}
                  end
                  className={({ isActive }) =>
                    `${linkBase} ${
                      isActive
                        ? "bg-surface-200 text-light-0"
                        : "text-muted-100 hover:bg-surface-100 hover:text-light-0"
                    }`
                  }
                >
                  {li.name}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}

export default NavBar;
