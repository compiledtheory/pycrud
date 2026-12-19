import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

import {
  checkoutCart,
  fetchCart,
  removeCartItem,
  updateCartItemQuantity,
} from "../api/cartApi";
import { ActionBar } from "../components/layout/ActionBar";
import { Card } from "../components/layout/Card";
import { ListRow } from "../components/layout/ListRow";
import { PageLayout } from "../components/layout/PageLayout";
import { Button } from "../components/ui/Button";
import { DataList } from "../components/ui/DataList";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorState } from "../components/ui/ErrorState";
import { LoadingState } from "../components/ui/LoadingState";
import { QuantityStepper } from "../components/ui/QuantityStepper";
import { StatGrid, StatItem } from "../components/ui/StatGrid";
import { useAsyncData } from "../hooks/useAsyncData";
import { ROUTES } from "../routes/routes";
import { Cart, CartItem } from "../types/cart";
import { formatPrice } from "../utils/formatters";

export function CartPage(): React.ReactElement {
  const navigate = useNavigate();
  const { data: cart, loading, error, reload } = useAsyncData<Cart>(fetchCart);

  const [busyItemId, setBusyItemId] = useState<number | null>(null);
  const [checkoutLoading, setCheckoutLoading] = useState<boolean>(false);
  const [actionError, setActionError] = useState<string>("");

  async function handleUpdateQuantity(
    item: CartItem,
    nextQuantity: number
  ): Promise<void> {
    setActionError("");
    setBusyItemId(item.id);

    try {
      await updateCartItemQuantity(item.id, { quantity: nextQuantity });
      await reload();
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Nie udało się zaktualizować ilości.";
      setActionError(message);
      toast.error(message);
    } finally {
      setBusyItemId(null);
    }
  }

  async function handleRemoveItem(item: CartItem): Promise<void> {
    setActionError("");
    setBusyItemId(item.id);

    try {
      await removeCartItem(item.id);
      toast.success(`Usunięto "${item.name}" z koszyka.`);
      await reload();
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Nie udało się usunąć pozycji z koszyka.";
      setActionError(message);
      toast.error(message);
    } finally {
      setBusyItemId(null);
    }
  }

  async function handleCheckout(): Promise<void> {
    setActionError("");
    setCheckoutLoading(true);

    try {
      const order = await checkoutCart();
      toast.success(`Utworzono zamówienie ${order.order_number}.`);
      navigate(ROUTES.ORDERS);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Nie udało się złożyć zamówienia.";
      setActionError(message);
      toast.error(message);
    } finally {
      setCheckoutLoading(false);
    }
  }

  const isCartEmpty = !cart || cart.items.length === 0;
  const summaryStats: StatItem[] = cart
    ? [
        { label: "Liczba sztuk", value: cart.items_count },
        { label: "Suma koszyka", value: formatPrice(cart.total_price) },
      ]
    : [];

  return (
    <PageLayout title="Koszyk">
      {loading && <LoadingState message="Ładowanie koszyka..." />}
      {error && <ErrorState message={error} />}

      {!loading && !error && cart && (
        <section className="stack">
          <StatGrid items={summaryStats} />

          <Card title="Pozycje w koszyku" wide>
            <section className="stack">
              {actionError && <ErrorState message={actionError} />}

              {isCartEmpty ? (
                <EmptyState
                  title="Twój koszyk jest pusty."
                  description="Dodaj produkty ze sklepu, aby złożyć zamówienie."
                  action={
                    <Link to={ROUTES.PRODUCTS}>Przejdź do produktów</Link>
                  }
                />
              ) : (
                <>
                  <DataList<CartItem>
                    items={cart.items}
                    getKey={(item) => item.id}
                    renderItem={(item) => {
                      const isBusy = busyItemId === item.id || checkoutLoading;
                      const reachedStockLimit =
                        item.available_quantity !== null &&
                        item.quantity >= item.available_quantity;

                      return (
                        <ListRow
                          actions={
                            <>
                              <QuantityStepper
                                quantity={item.quantity}
                                disabled={isBusy}
                                disableDecrement={item.quantity <= 1}
                                disableIncrement={reachedStockLimit}
                                onDecrement={() =>
                                  handleUpdateQuantity(item, item.quantity - 1)
                                }
                                onIncrement={() =>
                                  handleUpdateQuantity(item, item.quantity + 1)
                                }
                              />
                              <Button
                                variant="danger"
                                disabled={isBusy}
                                onClick={() => handleRemoveItem(item)}
                              >
                                Usuń
                              </Button>
                            </>
                          }
                        >
                          <strong>{item.name}</strong>
                          <p>
                            Cena jednostkowa: {formatPrice(item.unit_price)} •
                            Wartość pozycji: {formatPrice(item.subtotal)}
                          </p>
                          {item.available_quantity !== null && (
                            <p>
                              Dostępne w magazynie: {item.available_quantity}{" "}
                              szt.
                            </p>
                          )}
                        </ListRow>
                      );
                    }}
                  />

                  <ActionBar>
                    <Button
                      disabled={isCartEmpty || busyItemId !== null}
                      loading={checkoutLoading}
                      loadingText="Składanie zamówienia..."
                      onClick={handleCheckout}
                    >
                      Złóż zamówienie ({formatPrice(cart.total_price)})
                    </Button>
                  </ActionBar>
                </>
              )}
            </section>
          </Card>
        </section>
      )}
    </PageLayout>
  );
}
