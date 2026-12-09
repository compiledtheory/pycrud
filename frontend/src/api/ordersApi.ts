import { apiGet, apiPost } from "./client";
import { DashboardSummary, Order } from "../types/order";

export function fetchOrders(): Promise<Order[]> {
  return apiGet<Order[]>("/orders");
}

export function fetchOrderById(orderId: number | string): Promise<Order> {
  return apiGet<Order>(`/orders/${orderId}`);
}

export function fetchDashboardSummary(): Promise<DashboardSummary> {
  return apiGet<DashboardSummary>("/orders/dashboard/summary");
}

export function completeOrder(
  orderId: number | string,
  idempotencyKey: string
): Promise<Order> {
  return apiPost<Order>(`/orders/${orderId}/complete`, undefined, {
    "Idempotency-Key": idempotencyKey,
  });
}

export function cancelOrder(orderId: number | string): Promise<Order> {
  return apiPost<Order>(`/orders/${orderId}/cancel`);
}
