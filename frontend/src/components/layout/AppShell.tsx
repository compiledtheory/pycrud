import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

import { logoutUser } from "../../api/authApi";
import { ROUTES } from "../../routes/routes";
import { Navbar, NavItem } from "./Navbar";

const APP_NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", to: ROUTES.DASHBOARD },
  { label: "Produkty", to: ROUTES.PRODUCTS },
  { label: "Koszyk", to: ROUTES.CART },
  { label: "Zamówienia", to: ROUTES.ORDERS },
];

export interface AppShellProps {
  userEmail: string;
  children: React.ReactNode;
}

export function AppShell({
  userEmail,
  children,
}: AppShellProps): React.ReactElement {
  const navigate = useNavigate();
  const [logoutLoading, setLogoutLoading] = useState<boolean>(false);

  async function handleLogout(): Promise<void> {
    setLogoutLoading(true);
    try {
      await logoutUser();
      toast.info("Wylogowano pomyślnie.");
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Błąd podczas wylogowywania.";
      toast.error(message);
    } finally {
      setLogoutLoading(false);
      navigate(ROUTES.LOGIN);
    }
  }

  return (
    <>
      <Navbar
        brand="Sklep ZTP"
        items={APP_NAV_ITEMS}
        userLabel={userEmail}
        logoutLoading={logoutLoading}
        onLogout={handleLogout}
      />
      {children}
    </>
  );
}
