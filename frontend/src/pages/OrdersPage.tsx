import React from "react";
import { Link } from "react-router-dom";

import { fetchOrders } from "../api/ordersApi";
import { Card } from "../components/layout/Card";
import { ListRow } from "../components/layout/ListRow";
import { PageLayout } from "../components/layout/PageLayout";
import { DataList } from "../components/ui/DataList";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorState } from "../components/ui/ErrorState";
import { LoadingState } from "../components/ui/LoadingState";
import { StatusBadge } from "../components/ui/StatusBadge";
import { useAsyncData } from "../hooks/useAsyncData";
import { ROUTES } from "../routes/routes";
import { Order } from "../types/order";
import { formatDateTime, formatPrice } from "../utils/formatters";

export function OrdersPage(): React.ReactElement {
  const {
    data: orders,
    loading,
    error,
  } = useAsyncData<Order[]>(fetchOrders);

  return (
    <PageLayout title="Historia zamówień">
      <Card wide>
        {loading && <LoadingState message="Ładowanie zamówień..." />}
        {error && <ErrorState message={error} />}

        {!loading && !error && orders && orders.length === 0 && (
          <EmptyState
            title="Brak złożonych zamówień."
            description="Dodaj produkty do koszyka i złóż pierwsze zamówienie."
            action={<Link to={ROUTES.PRODUCTS}>Przejdź do produktów</Link>}
          />
        )}

        {!loading && !error && orders && orders.length > 0 && (
          <DataList<Order>
            items={orders}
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
                <p>Liczba produktów: {order.items_count}</p>
                <p>Suma zamówienia: {formatPrice(order.total_price)}</p>
                <p>Utworzono: {formatDateTime(order.created_at)}</p>
              </ListRow>
            )}
          />
        )}
      </Card>
    </PageLayout>
  );
}
