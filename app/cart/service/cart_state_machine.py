from app.cart.model.cart_status import CartStatus
from app.cart.service.cart_errors import CartValidationError

ALLOWED_STATUS_TRANSITIONS: dict[CartStatus, set[CartStatus]] = {
    CartStatus.PENDING: {
        CartStatus.COMPLETED,
        CartStatus.CANCELLED,
    },
    CartStatus.COMPLETED: set(),
    CartStatus.CANCELLED: set(),
}


def validate_status_transition(
    current_status: str,
    new_status: str,
) -> None:
    allowed_statuses = ALLOWED_STATUS_TRANSITIONS.get(current_status)

    if allowed_statuses is None:
        raise CartValidationError(
            f"Nieznany aktualny status zamówienia: {current_status}."
        )

    if new_status not in allowed_statuses:
        raise CartValidationError(
            f"Nie można zmienić statusu zamówienia z {current_status} na {new_status}."
        )
