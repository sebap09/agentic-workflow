import { NavLink } from "react-router";
import "./navbar.css";

const links = [
  { to: "/", label: "Home" },
  { to: "/mailbox", label: "Mailbox" },
  { to: "/backoffice-console", label: "Backoffice console" },
];

export const NavBar = () => (
  <nav className="navbar">
    <h1 className="navbar__title">Backoffice Console</h1>
    {links.map(({ to, label }) => (
      <NavLink
        key={to}
        to={to}
        className={({ isActive }) =>
          `navbar__button navbar__button--secondary${isActive ? " navbar__button--active" : ""}`
        }
      >
        {label}
      </NavLink>
    ))}
  </nav>
);