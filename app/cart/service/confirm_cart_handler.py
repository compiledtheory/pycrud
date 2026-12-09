from datetime import datetime
from decimal import Decimal

from sqlalchemy.orm import Session

from app.cart.data import cart_repository
from app.cart.model.cart_orm import CartDraftORM
from app.cart.model.cart_schema import OrderLineSnapshot, OrderResponse
from app.cart.service.cart_errors import (
    CartValidationError,
    InsufficientStockError,
    ProductNotFoundError,
)
from app.cart.service.cart_query_service import build_order_response
from app.cart.service.confirm_cart_command import ConfirmCartCommand
from app.REST.model.products.product_orm import ProductORM


def handle_confirm_cart(db: Session, command: ConfirmCartCommand) -> OrderResponse:
    try:
        draft = _get_cart_draft(db, command.user_id)
        products = _lock_cart_products(db, draft)
        lines, total_price, items_count = _build_order_lines(draft, products)
        _decrement_stock(db, lines)
        order = _create_order(
            db, command.user_id, lines, total_price, items_count
        )
        cart_repository.delete_draft(db, draft)
        response = build_order_response(order)
        db.commit()
        return response
    except Exception:
        db.rollback()
        raise


def _get_cart_draft(db: Session, user_id: int) -> CartDraftORM:
    draft = cart_repository.get_draft_by_user(db, user_id, for_update=True)
    if draft is None or not draft.items:
        raise CartValidationError("Nie można zatwierdzić pustego koszyka.")
    return draft


def _lock_cart_products(
    db: Session, draft: CartDraftORM
) -> dict[int, ProductORM]:
    products: dict[int, ProductORM] = {}
    product_ids = sorted({item.item_id for item in draft.items})
    for product_id in product_ids:
        product = cart_repository.get_product_by_id(
            db, product_id, for_update=True
        )
        if product is None:
            raise ProductNotFoundError("Produkt z koszyka nie jest już dostępny.")
        products[product_id] = product
    return products


def _build_order_lines(
    draft: CartDraftORM, products: dict[int, ProductORM]
) -> tuple[list[OrderLineSnapshot], Decimal, int]:
    lines: list[OrderLineSnapshot] = []
    total_price = Decimal("0.00")
    items_count = 0

    for draft_item in draft.items:
        product = products[draft_item.item_id]
        if draft_item.quantity > product.available_quantity:
            raise InsufficientStockError(
                f"Dostępna ilość produktu '{product.name}' wynosi "
                f"{product.available_quantity}."
            )

        unit_price = Decimal(str(product.price))
        lines.append(
            OrderLineSnapshot(
                product_id=product.id,
                name=product.name,
                category_id=product.category_id,
                unit_price=unit_price,
                quantity=draft_item.quantity,
            )
        )
        total_price += unit_price * draft_item.quantity
        items_count += draft_item.quantity

    return lines, total_price, items_count


def _decrement_stock(db: Session, lines: list[OrderLineSnapshot]) -> None:
    for line in lines:
        if not cart_repository.decrement_product_stock(
            db, line.product_id, line.quantity
        ):
            raise InsufficientStockError(
                f"Dostępna ilość produktu '{line.name}' jest niewystarczająca."
            )


def _create_order(
    db: Session,
    user_id: int,
    lines: list[OrderLineSnapshot],
    total_price: Decimal,
    items_count: int,
):
    today = datetime.now().strftime("%Y%m%d")
    prefix = f"ZAM-{today}-"
    sequence = cart_repository.next_daily_order_sequence(db, prefix)
    return cart_repository.create_order(
        db,
        user_id=user_id,
        order_number=f"{prefix}{sequence:06d}",
        items_count=items_count,
        total_price=total_price,
        lines=lines,
    )