import React from "react";
import { Navigate } from "react-router-dom";

import { useCurrentUser } from "../../hooks/useCurrentUser";
import { ROUTES } from "../../routes/routes";
import { AppShell } from "../layout/AppShell";
import { PageLayout } from "../layout/PageLayout";
import { LoadingState } from "../ui/LoadingState";

export interface ProtectedRouteProps {
  children: React.ReactElement;
}

export function ProtectedRoute({
  children,
}: ProtectedRouteProps): React.ReactElement {
  const { user, loading } = useCurrentUser();

  if (loading) {
    return (
      <PageLayout>
        <LoadingState message="Sprawdzanie sesji..." />
      </PageLayout>
    );
  }

  if (!user) {
    return <Navigate to={ROUTES.LOGIN} replace />;
  }

  return <AppShell userEmail={user.email}>{children}</AppShell>;
}
