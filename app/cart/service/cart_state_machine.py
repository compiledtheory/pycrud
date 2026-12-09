from app.cart.model.cart_status import CartStatus

ALLOWED_STATUS_TRANSITIONS = {
    CartStatus.PENDING: {
        CartStatus.COMPLETED,
        CartStatus.CANCELLED
    },
    CartStatus.COMPLETED: set(),
    CartStatus.CANCELLED: set(),
}

def validate_status_transition(
    current_status: str,
    new_status: str,
) -> bool:
    return new_status in ALLOWED_STATUS_TRANSITIONS.get(current_status, set())