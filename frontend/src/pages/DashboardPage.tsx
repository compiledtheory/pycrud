import React from "react";
import { Link } from "react-router-dom";

import { fetchDashboardSummary } from "../api/ordersApi";
import { Card } from "../components/layout/Card";
import { ListRow } from "../components/layout/ListRow";
import { PageLayout } from "../components/layout/PageLayout";
import { DataList } from "../components/ui/DataList";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorState } from "../components/ui/ErrorState";
import { LoadingState } from "../components/ui/LoadingState";
import { StatGrid, StatItem } from "../components/ui/StatGrid";
import { StatusBadge } from "../components/ui/StatusBadge";
import { useAsyncData } from "../hooks/useAsyncData";
import { ROUTES } from "../routes/routes";
import { DashboardSummary, Order } from "../types/order";
import { formatDateTime, formatPrice } from "../utils/formatters";

export function DashboardPage(): React.ReactElement {
  const {
    data: summary,
    loading,
    error,
  } = useAsyncData<DashboardSummary>(fetchDashboardSummary);

  const statItems: StatItem[] = summary
    ? [
        { label: "Wszystkie zamówienia", value: summary.total_orders },
        { label: "Oczekujące", value: summary.pending_orders },
        { label: "Zakończone", value: summary.completed_orders },
        { label: "Anulowane", value: summary.cancelled_orders },
      ]
    : [];

  return (
    <PageLayout title="Dashboard">
      {loading && <LoadingState message="Ładowanie podsumowania..." />}
      {error && <ErrorState message={error} />}

      {!loading && !error && summary && (
        <section className="stack">
          <StatGrid items={statItems} />

          <Card title="Ostatnie zamówienie" wide>
            {summary.last_order ? (
              <ListRow
                actions={
                  <>
                    <StatusBadge status={summary.last_order.status} />
                    <Link to={ROUTES.orderDetails(summary.last_order.id)}>
                      Zobacz szczegóły
                    </Link>
                  </>
                }
              >
                <strong>{summary.last_order.order_number}</strong>
                <p>Liczba produktów: {summary.last_order.items_count}</p>
                <p>Suma: {formatPrice(summary.last_order.total_price)}</p>
                <p>Utworzono: {formatDateTime(summary.last_order.created_at)}</p>
              </ListRow>
            ) : (
              <EmptyState
                title="Brak zamówień."
                description="Dodaj produkty do koszyka i złóż pierwsze zamówienie."
                action={<Link to={ROUTES.PRODUCTS}>Przejdź do produktów</Link>}
              />
            )}
          </Card>

          <Card title="Ostatnie zamówienia" wide>
            {summary.recent_orders.length === 0 ? (
              <EmptyState
                title="Brak ostatnich zamówień."
                description="Historia pojawi się po złożeniu pierwszego zamówienia."
              />
            ) : (
              <DataList<Order>
                items={summary.recent_orders}
                getKey={(order) => order.id}
                renderItem={(order) => (
                  <ListRow
                    actions={
                      <>
                        <StatusBadge status={order.status} />
                        <Link to={ROUTES.orderDetails(order.id)}>Szczegóły</Link>
                      </>
                    }
                  >
                    <strong>{order.order_number}</strong>
                    <p>
                      Produkty: {order.items_count} • Suma:{" "}
                      {formatPrice(order.total_price)}
                    </p>
                  </ListRow>
                )}
              />
            )}
          </Card>
        </section>
      )}
    </PageLayout>
  );
}
