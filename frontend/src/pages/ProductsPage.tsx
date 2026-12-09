import React, { useCallback, useMemo, useState } from "react";
import { toast } from "react-toastify";

import { addCartItem, fetchCart } from "../api/cartApi";
import { fetchProducts } from "../api/productsApi";
import { Card } from "../components/layout/Card";
import { FilterBar } from "../components/layout/FilterBar";
import { ListRow } from "../components/layout/ListRow";
import { PageLayout } from "../components/layout/PageLayout";
import { DataList } from "../components/ui/DataList";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorState } from "../components/ui/ErrorState";
import { FormField } from "../components/ui/FormField";
import { LoadingState } from "../components/ui/LoadingState";
import { QuantityAction } from "../components/ui/QuantityAction";
import { SelectField, SelectOption } from "../components/ui/SelectField";
import { useAsyncData } from "../hooks/useAsyncData";
import { Cart } from "../types/cart";
import { Product } from "../types/product";
import { formatPrice } from "../utils/formatters";

interface ProductsPageData {
  products: Product[];
  cart: Cart;
}

const ALL_VALUE = "ALL";
const AVAILABILITY_OPTIONS: SelectOption[] = [
  { value: ALL_VALUE, label: "Wszystkie" },
  { value: "IN_STOCK", label: "Tylko dostępne" },
];

export function ProductsPage(): React.ReactElement {
  const loadProductsAndCart = useCallback(async (): Promise<ProductsPageData> => {
    const [products, cart] = await Promise.all([fetchProducts(), fetchCart()]);
    return { products, cart };
  }, []);

  const { data, loading, error, reload } =
    useAsyncData<ProductsPageData>(loadProductsAndCart);

  const [selectedCategory, setSelectedCategory] = useState<string>(ALL_VALUE);
  const [availabilityFilter, setAvailabilityFilter] =
    useState<string>(ALL_VALUE);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [addingProductId, setAddingProductId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string>("");

  const products = useMemo(() => data?.products ?? [], [data]);
  const cartItemsByProductId = useMemo(() => {
    const map: Record<number, number> = {};
    for (const item of data?.cart.items ?? []) {
      map[item.product_id] = item.quantity;
    }
    return map;
  }, [data]);

  const categoryOptions = useMemo<SelectOption[]>(() => {
    const uniqueCategories = Array.from(
      new Set(products.map((product) => product.category.name))
    );
    return [
      { value: ALL_VALUE, label: "Wszystkie kategorie" },
      ...uniqueCategories.map((name) => ({ value: name, label: name })),
    ];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return products.filter((product) => {
      const matchesCategory =
        selectedCategory === ALL_VALUE ||
        product.category.name === selectedCategory;
      const matchesAvailability =
        availabilityFilter === ALL_VALUE || product.available_quantity > 0;
      const matchesSearch =
        query === "" || product.name.toLowerCase().includes(query);

      return matchesCategory && matchesAvailability && matchesSearch;
    });
  }, [products, selectedCategory, availabilityFilter, searchQuery]);

  function getSelectedQuantity(productId: number): number {
    return quantities[productId] ?? 1;
  }

  function handleQuantityChange(productId: number, value: number): void {
    setQuantities((prev) => ({ ...prev, [productId]: value }));
  }

  async function handleAddToCart(product: Product): Promise<void> {
    const quantity = getSelectedQuantity(product.id);
    setActionError("");
    setAddingProductId(product.id);

    try {
      await addCartItem({ product_id: product.id, quantity });
      toast.success(`Dodano ${quantity} szt. "${product.name}" do koszyka.`);
      setQuantities((prev) => ({ ...prev, [product.id]: 1 }));
      await reload();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Nie udało się dodać do koszyka.";
      setActionError(message);
      toast.error(message);
    } finally {
      setAddingProductId(null);
    }
  }

  return (
    <PageLayout title="Produkty">
      <Card wide>
        <section className="stack">
          <FilterBar>
            <SelectField
              id="filter-category"
              label="Kategoria"
              value={selectedCategory}
              options={categoryOptions}
              onChange={setSelectedCategory}
            />
            <SelectField
              id="filter-availability"
              label="Dostępność"
              value={availabilityFilter}
              options={AVAILABILITY_OPTIONS}
              onChange={setAvailabilityFilter}
            />
            <FormField
              id="filter-search"
              label="Szukaj produktu"
              value={searchQuery}
              placeholder="Nazwa produktu..."
              onChange={setSearchQuery}
            />
          </FilterBar>

          {loading && <LoadingState message="Ładowanie produktów..." />}
          {error && <ErrorState message={error} />}
          {actionError && <ErrorState message={actionError} />}

          {!loading && !error && filteredProducts.length === 0 && (
            <EmptyState
              title="Brak produktów spełniających kryteria."
              description="Zmień filtry wyszukiwania, aby zobaczyć dostępne produkty."
            />
          )}

          {!loading && !error && filteredProducts.length > 0 && (
            <DataList<Product>
              items={filteredProducts}
              getKey={(product) => product.id}
              renderItem={(product) => {
                const inCart = cartItemsByProductId[product.id] ?? 0;
                const remainingStock = Math.max(
                  0,
                  product.available_quantity - inCart
                );
                const isOutOfStock = remainingStock === 0;

                return (
                  <ListRow
                    actions={
                      <QuantityAction
                        inputId={`qty-${product.id}`}
                        quantity={getSelectedQuantity(product.id)}
                        min={1}
                        max={remainingStock > 0 ? remainingStock : 1}
                        disabled={isOutOfStock}
                        loading={addingProductId === product.id}
                        buttonLabel="Dodaj do koszyka"
                        disabledLabel={
                          product.available_quantity === 0
                            ? "Brak w magazynie"
                            : "Limit w koszyku"
                        }
                        onQuantityChange={(val) =>
                          handleQuantityChange(product.id, val)
                        }
                        onSubmit={() => handleAddToCart(product)}
                      />
                    }
                  >
                    <strong>{product.name}</strong>
                    <p>Kategoria: {product.category.name}</p>
                    <p>Cena: {formatPrice(product.price)}</p>
                    <p>
                      Dostępne w magazynie: {product.available_quantity} szt.
                      {inCart > 0 && (
                        <span className="badge-muted">
                          W koszyku: {inCart} szt.
                        </span>
                      )}
                    </p>
                  </ListRow>
                );
              }}
            />
          )}
        </section>
      </Card>
    </PageLayout>
  );
}
