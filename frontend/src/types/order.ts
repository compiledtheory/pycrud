export type OrderStatus = "PENDING" | "COMPLETED" | "CANCELLED";

export interface OrderItem {
  id: number;
  product_id: number;
  name: string;
  category_id: number;
  unit_price: string;
  quantity: number;
  subtotal: string;
}

export interface Order {
  id: number;
  order_number: string;
  status: OrderStatus;
  items_count: number;
  total_price: string;
  created_at: string;
  items: OrderItem[];
}

export interface DashboardSummary {
  total_orders: number;
  pending_orders: number;
  completed_orders: number;
  cancelled_orders: number;
  last_order: Order | null;
  recent_orders: Order[];
}
