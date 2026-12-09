from sqlalchemy.orm import Session

from app.cart.data import cart_repository
from app.cart.model.cart_schema import DashboardSummaryResponse
from app.cart.model.cart_status import CartStatus
from app.cart.service.cart_query_service import build_order_response


def get_dashboard_summary(
    db: Session,
    user_id: int,
) -> DashboardSummaryResponse:
    orders = cart_repository.list_orders_for_user(db, user_id)

    total_orders = len(orders)
    pending_orders = sum(
        1 for order in orders if order.status == CartStatus.PENDING.value
    )
    completed_orders = sum(
        1 for order in orders if order.status == CartStatus.COMPLETED.value
    )
    cancelled_orders = sum(
        1 for order in orders if order.status == CartStatus.CANCELLED.value
    )

    last_order = build_order_response(orders[0]) if orders else None
    recent_orders = [build_order_response(order) for order in orders[:5]]

    return DashboardSummaryResponse(
        total_orders=total_orders,
        pending_orders=pending_orders,
        completed_orders=completed_orders,
        cancelled_orders=cancelled_orders,
        last_order=last_order,
        recent_orders=recent_orders,
    )
