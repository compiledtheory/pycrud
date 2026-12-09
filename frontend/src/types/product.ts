export interface Category {
  id: number;
  name: string;
  min_price: number;
  max_price: number;
}

export interface Product {
  id: number;
  name: string;
  price: number;
  available_quantity: number;
  category: Category;
}
