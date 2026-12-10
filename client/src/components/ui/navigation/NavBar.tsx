import { Link, NavLink } from "react-router";
import type { NavBarProps, NavItem } from "./types";

const linkBase =
  "block rounded-lg px-3.5 py-2.5 text-[15px] font-medium motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-0";

function NavBar({ navItems }: NavBarProps) {
  return (
    <header className="border-b border-line-100">
      <div className="page-container flex flex-wrap items-center justify-between gap-4 py-4">
        {/* aria-label so screen readers say "SWE Handbook" rather than
            reading out the brackets. */}
        <Link
          to="/"
          aria-label="SWE Handbook"
          className="flex items-baseline gap-2 font-display text-xl font-bold text-light-0"
        >
          <span className="font-mono font-medium text-green-100">{`{SWE}`}</span>
          Handbook
        </Link>
        <nav aria-label="Main">
          <ul className="flex flex-wrap items-center gap-1">
            {navItems.map((li: NavItem) => (
              <li key={li.link}>
                <NavLink
                  to={li.link}
                  // Pages under a link keep it highlighted (/study/react
                  // under Study), except Home: every URL is under "/".
                  end={li.link === "/"}
                  className={({ isActive }) =>
                    `${linkBase} ${
                      isActive
                        ? " text-light-0"
                        : "text-muted-100 hover:text-light-0"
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
