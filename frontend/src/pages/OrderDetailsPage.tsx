import React from "react";
import { useParams } from "react-router-dom";

import { PageLayout } from "../components/layout/PageLayout";

export function OrderDetailsPage(): React.ReactElement {
  const { orderId } = useParams<{ orderId: string }>();

  return (
    <PageLayout title={`Zamówienie #${orderId ?? ""}`}>
      <p>Szczegóły zamówienia — w przygotowaniu.</p>
    </PageLayout>
  );
}
