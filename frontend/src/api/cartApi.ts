import { apiDelete, apiGet, apiPatch, apiPost } from "./client";
import {
  AddCartItemRequest,
  Cart,
  UpdateCartItemQuantityRequest,
} from "../types/cart";
import { Order } from "../types/order";

export function fetchCart(): Promise<Cart> {
  return apiGet<Cart>("/cart");
}

export function addCartItem(payload: AddCartItemRequest): Promise<Cart> {
  return apiPost<Cart, AddCartItemRequest>("/cart/items", payload);
}

export function updateCartItemQuantity(
  itemId: number,
  payload: UpdateCartItemQuantityRequest
): Promise<Cart> {
  return apiPatch<Cart, UpdateCartItemQuantityRequest>(
    `/cart/items/${itemId}`,
    payload
  );
}

export function removeCartItem(itemId: number): Promise<Cart> {
  return apiDelete<Cart>(`/cart/items/${itemId}`);
}

export function checkoutCart(): Promise<Order> {
  return apiPost<Order>("/cart/checkout");
}
