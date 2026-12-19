import React, { useCallback, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { toast } from "react-toastify";

import { cancelOrder, completeOrder, fetchOrderById } from "../api/ordersApi";
import { ActionBar } from "../components/layout/ActionBar";
import { Card } from "../components/layout/Card";
import { ListRow } from "../components/layout/ListRow";
import { PageLayout } from "../components/layout/PageLayout";
import { Button } from "../components/ui/Button";
import { DataList } from "../components/ui/DataList";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorState } from "../components/ui/ErrorState";
import { InfoBox } from "../components/ui/InfoBox";
import { LoadingState } from "../components/ui/LoadingState";
import { StatGrid, StatItem } from "../components/ui/StatGrid";
import { StatusBadge } from "../components/ui/StatusBadge";
import { useAsyncData } from "../hooks/useAsyncData";
import { ROUTES } from "../routes/routes";
import { Order, OrderItem } from "../types/order";
import { formatDateTime, formatPrice } from "../utils/formatters";

export function OrderDetailsPage(): React.ReactElement {
  const { orderId } = useParams<{ orderId: string }>();

  const loadOrder = useCallback((): Promise<Order> => {
    if (!orderId) {
      return Promise.reject(new Error("Nieprawidłowy identyfikator zamówienia."));
    }
    return fetchOrderById(orderId);
  }, [orderId]);

  const {
    data: order,
    loading,
    error,
    reload,
  } = useAsyncData<Order>(loadOrder);

  const [completeLoading, setCompleteLoading] = useState<boolean>(false);
  const [cancelLoading, setCancelLoading] = useState<boolean>(false);
  const [actionError, setActionError] = useState<string>("");

  async function handleComplete(): Promise<void> {
    if (!order) return;

    setActionError("");
    setCompleteLoading(true);
    try {
      await completeOrder(order.id, crypto.randomUUID());
      toast.success("Zamówienie zostało zakończone.");
      await reload();
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Nie udało się zakończyć zamówienia.";
      setActionError(message);
      toast.error(message);
    } finally {
      setCompleteLoading(false);
    }
  }

  async function handleCancel(): Promise<void> {
    if (!order) return;

    const confirmed = window.confirm(
      "Czy na pewno chcesz anulować to zamówienie?"
    );
    if (!confirmed) {
      return;
    }

    setActionError("");
    setCancelLoading(true);
    try {
      await cancelOrder(order.id);
      toast.success("Zamówienie zostało anulowane.");
      await reload();
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Nie udało się anulować zamówienia.";
      setActionError(message);
      toast.error(message);
    } finally {
      setCancelLoading(false);
    }
  }

  const statItems: StatItem[] = order
    ? [
        { label: "Numer zamówienia", value: order.order_number },
        { label: "Liczba sztuk", value: order.items_count },
        { label: "Suma", value: formatPrice(order.total_price) },
      ]
    : [];

  return (
    <PageLayout title={`Szczegóły zamówienia #${orderId ?? ""}`}>
      <p>
        <Link to={ROUTES.ORDERS}>← Powrót do historii zamówień</Link>
      </p>

      {loading && <LoadingState message="Ładowanie szczegółów zamówienia..." />}
      {error && <ErrorState message={error} />}

      {!loading && !error && order && (
        <section className="stack">
          <StatGrid items={statItems} />

          <Card title="Status i pozycje zamówienia" wide>
            <section className="stack">
              <ListRow actions={<StatusBadge status={order.status} />}>
                <strong>{order.order_number}</strong>
                <p>Data utworzenia: {formatDateTime(order.created_at)}</p>
              </ListRow>

              {actionError && <ErrorState message={actionError} />}

              {order.items.length === 0 ? (
                <EmptyState title="Brak pozycji w zamówieniu." />
              ) : (
                <DataList<OrderItem>
                  items={order.items}
                  getKey={(item) => item.id}
                  renderItem={(item) => (
                    <ListRow
                      actions={<strong>{formatPrice(item.subtotal)}</strong>}
                    >
                      <strong>{item.name}</strong>
                      <p>
                        Ilość: {item.quantity} szt. • Cena jednostkowa:{" "}
                        {formatPrice(item.unit_price)}
                      </p>
                    </ListRow>
                  )}
                />
              )}

              {order.status === "PENDING" ? (
                <ActionBar>
                  <Button
                    variant="danger"
                    disabled={completeLoading}
                    loading={cancelLoading}
                    loadingText="Anulowanie..."
                    onClick={handleCancel}
                  >
                    Anuluj zamówienie
                  </Button>
                  <Button
                    disabled={cancelLoading}
                    loading={completeLoading}
                    loadingText="Kończenie zamówienia..."
                    onClick={handleComplete}
                  >
                    Zakończ zamówienie
                  </Button>
                </ActionBar>
              ) : (
                <InfoBox>
                  <p>
                    To zamówienie ma status <strong>{order.status}</strong> i nie
                    może zostać już zakończone ani anulowane.
                  </p>
                </InfoBox>
              )}
            </section>
          </Card>
        </section>
      )}
    </PageLayout>
  );
}
