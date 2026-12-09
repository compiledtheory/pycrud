export interface CartItem {
  id: number;
  product_id: number;
  name: string;
  category_id: number;
  unit_price: string;
  quantity: number;
  subtotal: string;
  available_quantity: number | null;
}

export interface Cart {
  id: number;
  items: CartItem[];
  items_count: number;
  total_price: string;
  created_at: string;
  updated_at: string;
}

export interface AddCartItemRequest {
  product_id: number;
  quantity: number;
}

export interface UpdateCartItemQuantityRequest {
  quantity: number;
}
