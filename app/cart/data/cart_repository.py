from datetime import datetime
from decimal import Decimal

from sqlalchemy import select, text, update
from sqlalchemy.orm import Session, selectinload

from app.REST.model.products.product_orm import ProductORM
from app.cart.model.cart_orm import (
    CartBatchORM,
    CartDraftItemORM,
    CartDraftORM,
    CartItemORM,
)
from app.cart.model.cart_schema import OrderLineSnapshot
from app.cart.model.cart_status import CartStatus
from app.cart.model.processed_command_orm import ProcessedCommandORM


def get_draft_by_user(
    db: Session, user_id: int, *, for_update: bool = False
) -> CartDraftORM | None:
    statement = (
        select(CartDraftORM)
        .where(CartDraftORM.user_id == user_id)
        .options(selectinload(CartDraftORM.items).selectinload(CartDraftItemORM.product))
    )
    if for_update:
        statement = statement.with_for_update()
    return db.scalar(statement)


def create_draft(db: Session, user_id: int) -> CartDraftORM:
    draft = CartDraftORM(user_id=user_id)
    db.add(draft)
    db.flush()
    return draft


def get_or_create_draft(db: Session, user_id: int) -> CartDraftORM:
    draft = get_draft_by_user(db, user_id, for_update=True)
    if draft is None:
        draft = create_draft(db, user_id)
    return draft


def get_product_by_id(
    db: Session, product_id: int, *, for_update: bool = False
) -> ProductORM | None:
    statement = select(ProductORM).where(ProductORM.id == product_id)
    if for_update:
        statement = statement.with_for_update()
    return db.scalar(statement)


def add_or_increment_draft_item(
    db: Session,
    draft: CartDraftORM,
    product: ProductORM,
    quantity: int,
) -> None:
    item = next((entry for entry in draft.items if entry.item_id == product.id), None)
    if item is None:
        draft.items.append(CartDraftItemORM(product=product, quantity=quantity))
    else:
        item.quantity += quantity
    draft.updated_at = datetime.now()
    db.flush()


def get_draft_item_for_user(
    db: Session, item_id: int, user_id: int, *, for_update: bool = False
) -> CartDraftItemORM | None:
    statement = (
        select(CartDraftItemORM)
        .join(CartDraftORM, CartDraftItemORM.draft_id == CartDraftORM.id)
        .where(
            CartDraftItemORM.id == item_id,
            CartDraftORM.user_id == user_id,
        )
        .options(selectinload(CartDraftItemORM.product))
    )
    if for_update:
        statement = statement.with_for_update(of=CartDraftORM)
    return db.scalar(statement)


def set_draft_item_quantity(
    db: Session, item: CartDraftItemORM, quantity: int
) -> CartDraftORM:
    item.quantity = quantity
    item.draft.updated_at = datetime.now()
    db.flush()
    return item.draft


def remove_draft_item(db: Session, item: CartDraftItemORM) -> CartDraftORM:
    draft = item.draft
    draft.items.remove(item)
    draft.updated_at = datetime.now()
    db.flush()
    return draft


def decrement_product_stock(db: Session, product_id: int, quantity: int) -> bool:
    result = db.execute(
        update(ProductORM)
        .where(
            ProductORM.id == product_id,
            ProductORM.available_quantity >= quantity,
        )
        .values(available_quantity=ProductORM.available_quantity - quantity)
        .execution_options(synchronize_session="fetch")
    )
    return result.rowcount == 1


def next_daily_order_sequence(db: Session, number_prefix: str) -> int:
    if db.bind is not None and db.bind.dialect.name == "postgresql":
        db.execute(text("LOCK TABLE cart_batches IN EXCLUSIVE MODE"))

    existing_numbers = db.scalars(
        select(CartBatchORM.cart_number).where(
            CartBatchORM.cart_number.like(f"{number_prefix}%")
        )
    ).all()
    return max(
        (int(number[len(number_prefix) :]) for number in existing_numbers),
        default=0,
    ) + 1


def create_order(
    db: Session,
    *,
    user_id: int,
    order_number: str,
    items_count: int,
    total_price: Decimal,
    lines: list[OrderLineSnapshot],
) -> CartBatchORM:
    order = CartBatchORM(
        user_id=user_id,
        cart_number=order_number,
        status=CartStatus.PENDING.value,
        items_count=items_count,
        total_price=total_price,
    )
    order.items.extend(
        CartItemORM(
            item_id=line.product_id,
            quantity=line.quantity,
            item_name=line.name,
            item_category=line.category_id,
            item_price=line.unit_price,
        )
        for line in lines
    )
    db.add(order)
    db.flush()
    return order


def delete_draft(db: Session, draft: CartDraftORM) -> None:
    db.delete(draft)
    db.flush()


def list_orders_for_user(db: Session, user_id: int) -> list[CartBatchORM]:
    statement = (
        select(CartBatchORM)
        .where(CartBatchORM.user_id == user_id)
        .options(selectinload(CartBatchORM.items))
        .order_by(CartBatchORM.created_at.desc(), CartBatchORM.id.desc())
    )
    return list(db.scalars(statement).all())


def get_order_for_user(
    db: Session, order_id: int, user_id: int, *, for_update: bool = False
) -> CartBatchORM | None:
    statement = (
        select(CartBatchORM)
        .where(CartBatchORM.id == order_id, CartBatchORM.user_id == user_id)
        .options(selectinload(CartBatchORM.items))
    )
    if for_update:
        statement = statement.with_for_update()
    return db.scalar(statement)


def save_order(db: Session, order: CartBatchORM) -> CartBatchORM:
    db.add(order)
    db.flush()
    return order


def get_processed_command(
    db: Session,
    command_name: str,
    idempotency_key: str,
) -> ProcessedCommandORM | None:
    statement = select(ProcessedCommandORM).where(
        ProcessedCommandORM.command_name == command_name,
        ProcessedCommandORM.idempotency_key == idempotency_key,
    )
    return db.scalar(statement)


def is_command_already_processed(
    db: Session,
    command_name: str,
    idempotency_key: str,
) -> bool:
    return (
        get_processed_command(
            db=db,
            command_name=command_name,
            idempotency_key=idempotency_key,
        )
        is not None
    )


def add_processed_command(
    db: Session,
    command_name: str,
    idempotency_key: str,
    user_id: int,
) -> ProcessedCommandORM:
    processed_command = ProcessedCommandORM(
        command_name=command_name,
        idempotency_key=idempotency_key,
        user_id=user_id,
    )
    db.add(processed_command)
    db.flush()
    return processed_command
