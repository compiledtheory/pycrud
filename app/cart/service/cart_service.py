from decimal import Decimal

from sqlalchemy.orm import Session

from app.cart.data import cart_repository
from app.cart.model.cart_schema import (
    CartItemResponse,
    CartResponse,
    OrderItemResponse,
    OrderResponse,
)
from app.cart.service.cart_errors import (
    CartNotFoundError,
    InsufficientStockError,
    ProductNotFoundError,
)


def _build_cart_response(draft) -> CartResponse:
    items: list[CartItemResponse] = []
    total = Decimal("0.00")
    count = 0
    for draft_item in draft.items:
        product = draft_item.product
        unit_price = Decimal(str(product.price))
        subtotal = unit_price * draft_item.quantity
        count += draft_item.quantity
        total += subtotal
        items.append(
            CartItemResponse(
                id=draft_item.id,
                product_id=product.id,
                name=product.name,
                category_id=product.category_id,
                unit_price=unit_price,
                quantity=draft_item.quantity,
                subtotal=subtotal,
                available_quantity=product.available_quantity,
            )
        )
    return CartResponse(
        id=draft.id,
        items=items,
        items_count=count,
        total_price=total,
        created_at=draft.created_at,
        updated_at=draft.updated_at,
    )


def _build_order_response(order) -> OrderResponse:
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


def get_cart(db: Session, user_id: int) -> CartResponse:
    try:
        draft = cart_repository.get_or_create_draft(db, user_id)
        response = _build_cart_response(draft)
        db.commit()
        return response
    except Exception:
        db.rollback()
        raise


def add_item(db: Session, user_id: int, product_id: int, quantity: int) -> CartResponse:
    try:
        draft = cart_repository.get_or_create_draft(db, user_id)
        product = cart_repository.get_product_by_id(db, product_id, for_update=True)
        if product is None:
            raise ProductNotFoundError("Produkt nie został znaleziony.")

        existing_item = next(
            (item for item in draft.items if item.item_id == product_id), None
        )
        new_quantity = quantity + (existing_item.quantity if existing_item else 0)
        if new_quantity > product.available_quantity:
            raise InsufficientStockError(
                f"Dostępna ilość produktu '{product.name}' wynosi {product.available_quantity}."
            )

        cart_repository.add_or_increment_draft_item(
            db, draft, product, quantity
        )
        response = _build_cart_response(draft)
        db.commit()
        return response
    except Exception:
        db.rollback()
        raise


def update_item_quantity(
    db: Session, user_id: int, cart_item_id: int, quantity: int
) -> CartResponse:
    try:
        item = cart_repository.get_draft_item_for_user(
            db, cart_item_id, user_id, for_update=True
        )
        if item is None:
            raise CartNotFoundError("Pozycja koszyka nie została znaleziona.")
        product = cart_repository.get_product_by_id(
            db, item.item_id, for_update=True
        )
        if product is None:
            raise ProductNotFoundError("Produkt nie został znaleziony.")
        if quantity > product.available_quantity:
            raise InsufficientStockError(
                f"Dostępna ilość produktu '{product.name}' wynosi {product.available_quantity}."
            )

        draft = cart_repository.set_draft_item_quantity(db, item, quantity)
        response = _build_cart_response(draft)
        db.commit()
        return response
    except Exception:
        db.rollback()
        raise


def remove_item(db: Session, user_id: int, cart_item_id: int) -> CartResponse:
    try:
        item = cart_repository.get_draft_item_for_user(
            db, cart_item_id, user_id, for_update=True
        )
        if item is None:
            raise CartNotFoundError("Pozycja koszyka nie została znaleziona.")

        draft = cart_repository.remove_draft_item(db, item)
        response = _build_cart_response(draft)
        db.commit()
        return response
    except Exception:
        db.rollback()
        raise


def list_orders(db: Session, user_id: int) -> list[OrderResponse]:
    return [
        _build_order_response(order)
        for order in cart_repository.list_orders_for_user(db, user_id)
    ]


def get_order(db: Session, user_id: int, order_id: int) -> OrderResponse:
    order = cart_repository.get_order_for_user(db, order_id, user_id)
    if order is None:
        raise CartNotFoundError("Zamówienie nie zostało znalezione.")
    return _build_order_response(order)