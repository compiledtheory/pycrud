import React from "react";
import { NavLink } from "react-router-dom";

import { Button } from "../ui/Button";

export interface NavItem {
  label: string;
  to: string;
}

export interface NavbarProps {
  brand: string;
  items: NavItem[];
  userLabel?: string;
  logoutLoading?: boolean;
  onLogout: () => void;
}

export function Navbar({
  brand,
  items,
  userLabel,
  logoutLoading = false,
  onLogout,
}: NavbarProps): React.ReactElement {
  return (
    <header className="navbar">
      <nav className="navbar-inner" aria-label="Nawigacja główna">
        <strong className="navbar-brand">{brand}</strong>

        <ul className="navbar-links">
          {items.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                className={({ isActive }) =>
                  isActive ? "navbar-link navbar-link-active" : "navbar-link"
                }
              >
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>

        <section className="navbar-actions">
          {userLabel && <span className="navbar-user">{userLabel}</span>}
          <Button
            variant="secondary"
            loading={logoutLoading}
            loadingText="Wylogowywanie..."
            onClick={onLogout}
          >
            Wyloguj
          </Button>
        </section>
      </nav>
    </header>
  );
}
