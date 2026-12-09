from decimal import Decimal

from sqlalchemy.orm import Session

from app.cart.data import cart_repository
from app.cart.model.cart_orm import CartBatchORM
from app.cart.model.cart_schema import OrderItemResponse, OrderResponse
from app.cart.service.cart_errors import CartNotFoundError


def build_order_response(order: CartBatchORM) -> OrderResponse:
    return OrderResponse(
        id=order.id,
        order_number=order.cart_number,
        status=order.status,
        items_count=order.items_count,
        total_price=Decimal(str(order.total_price)),
        created_at=order.created_at,
        items=[
            OrderItemResponse(
                id=item.id,
                product_id=item.item_id,
                name=item.item_name,
                category_id=item.item_category,
                unit_price=Decimal(str(item.item_price)),
                quantity=item.quantity,
                subtotal=Decimal(str(item.item_price)) * item.quantity,
            )
            for item in order.items
        ],
    )


def list_orders(db: Session, user_id: int) -> list[OrderResponse]:
    orders = cart_repository.list_orders_for_user(db, user_id)
    return [build_order_response(order) for order in orders]


def get_order(db: Session, user_id: int, order_id: int) -> OrderResponse:
    order = cart_repository.get_order_for_user(db, order_id, user_id)
    if order is None:
        raise CartNotFoundError("Zamówienie nie zostało znalezione.")
    return build_order_response(order)
