from sqlalchemy.orm import Session

from app.cart.data import cart_repository
from app.cart.model.cart_schema import OrderResponse
from app.cart.model.cart_status import CartStatus
from app.cart.service.cart_errors import CartNotFoundError, CartValidationError
from app.cart.service.cart_notification_service import (
    create_order_completed_notifications,
)
from app.cart.service.cart_query_service import build_order_response
from app.cart.service.cart_state_machine import validate_status_transition
from app.cart.service.complete_order_command import CompleteOrderCommand


def handle_complete_order(
    db: Session,
    command: CompleteOrderCommand,
) -> OrderResponse:
    if not command.idempotency_key or not command.idempotency_key.strip():
        raise CartValidationError("Nagłówek Idempotency-Key nie może być pusty.")

    if cart_repository.is_command_already_processed(
        db=db,
        command_name=command.command_name,
        idempotency_key=command.idempotency_key,
    ):
        order = cart_repository.get_order_for_user(
            db=db,
            order_id=command.order_id,
            user_id=command.user_id,
        )
        if order is None:
            raise CartNotFoundError("Zamówienie nie zostało znalezione.")
        return build_order_response(order)

    try:
        order = cart_repository.get_order_for_user(
            db=db,
            order_id=command.order_id,
            user_id=command.user_id,
            for_update=True,
        )
        if order is None:
            raise CartNotFoundError("Zamówienie nie zostało znalezione.")

        validate_status_transition(
            current_status=order.status,
            new_status=CartStatus.COMPLETED,
        )

        order.status = CartStatus.COMPLETED.value
        order = cart_repository.save_order(db, order)

        cart_repository.add_processed_command(
            db=db,
            command_name=command.command_name,
            idempotency_key=command.idempotency_key,
            user_id=command.user_id,
        )

        create_order_completed_notifications(
            db=db,
            order=order,
            user_email=command.completed_by,
            notify_email=command.notify_email,
            notify_push=command.notify_push,
        )

        response = build_order_response(order)
        db.commit()
        return response
    except Exception:
        db.rollback()
        raise
