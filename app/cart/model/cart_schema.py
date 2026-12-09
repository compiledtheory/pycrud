from datetime import datetime
from dataclasses import dataclass
from decimal import Decimal

from pydantic import BaseModel, Field


@dataclass(frozen=True)
class OrderLineSnapshot:
    product_id: int
    name: str
    category_id: int
    unit_price: Decimal
    quantity: int


class CartItemCreate(BaseModel):
    product_id: int = Field(..., strict=True, gt=0)
    quantity: int = Field(..., strict=True, gt=0)


class CartItemQuantityUpdate(BaseModel):
    quantity: int = Field(..., strict=True, gt=0)


class CartItemResponse(BaseModel):
    id: int
    product_id: int
    name: str
    category_id: int
    unit_price: Decimal
    quantity: int
    subtotal: Decimal
    available_quantity: int | None = None


class CartResponse(BaseModel):
    id: int
    items: list[CartItemResponse]
    items_count: int
    total_price: Decimal
    created_at: datetime
    updated_at: datetime


class OrderItemResponse(BaseModel):
    id: int
    product_id: int
    name: str
    category_id: int
    unit_price: Decimal
    quantity: int
    subtotal: Decimal


class OrderResponse(BaseModel):
    id: int
    order_number: str
    status: str
    items_count: int
    total_price: Decimal
    created_at: datetime
    items: list[OrderItemResponse]


class DashboardSummaryResponse(BaseModel):
    total_orders: int
    pending_orders: int
    completed_orders: int
    cancelled_orders: int
    last_order: OrderResponse | None
    recent_orders: list[OrderResponse]
