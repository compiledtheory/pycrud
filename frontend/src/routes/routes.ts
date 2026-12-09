export const ROUTES = {
  ROOT: "/",
  LOGIN: "/login",
  REGISTER: "/register",
  DASHBOARD: "/dashboard",
  PRODUCTS: "/products",
  CART: "/cart",
  ORDERS: "/orders",
  ORDER_DETAILS: "/orders/:orderId",
  orderDetails: (orderId: number | string): string => `/orders/${orderId}`,
} as const;
