import { apiGet } from "./client";
import { Product } from "../types/product";

export function fetchProducts(): Promise<Product[]> {
  return apiGet<Product[]>("/products");
}
