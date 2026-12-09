from sqlalchemy.orm import Session

from app.cart.data import cart_repository
from app.cart.model.cart_schema import OrderResponse
from app.cart.model.cart_status import CartStatus
from app.cart.service.cancel_order_command import CancelOrderCommand
from app.cart.service.cart_errors import CartNotFoundError
from app.cart.service.cart_query_service import build_order_response
from app.cart.service.cart_state_machine import validate_status_transition


def handle_cancel_order(
    db: Session,
    command: CancelOrderCommand,
) -> OrderResponse:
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
            new_status=CartStatus.CANCELLED,
        )

        order.status = CartStatus.CANCELLED.value
        order = cart_repository.save_order(db, order)

        response = build_order_response(order)
        db.commit()
        return response
    except Exception:
        db.rollback()
        raise
