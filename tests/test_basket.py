import re
from decimal import Decimal

from sqlalchemy import select

from app.REST.model.products.product_orm import ProductORM
from app.cart.model.processed_command_orm import ProcessedCommandORM
from app.notifications.model.notification_channel import NotificationChannel
from app.notifications.model.notification_orm import NotificationORM
from app.notifications.model.notification_status import NotificationStatus


def _register_and_login(client, email: str, password: str = "StrongP@ss1") -> None:
    register_resp = client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": password},
    )
    assert register_resp.status_code == 201, register_resp.text

    login_resp = client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": password},
    )
    assert login_resp.status_code == 200, login_resp.text
    assert "auth_token" in client.cookies


def _create_pending_order(client, db_session, email: str, quantity: int = 2):
    _register_and_login(client, email)
    product = db_session.scalar(select(ProductORM).order_by(ProductORM.id))
    assert product is not None

    add_resp = client.post(
        "/api/v1/cart/items",
        json={"product_id": product.id, "quantity": quantity},
    )
    assert add_resp.status_code == 201, add_resp.text

    checkout_resp = client.post("/api/v1/cart/checkout")
    assert checkout_resp.status_code == 201, checkout_resp.text
    return checkout_resp.json(), product


def _get_order_notifications(db_session, order_number: str):
    return db_session.scalars(
        select(NotificationORM).where(
            NotificationORM.content.contains(order_number)
        )
    ).all()


def test_checkout_creates_pending_order_and_decrements_stock(client, db_session):
    product = db_session.scalar(select(ProductORM).order_by(ProductORM.id))
    assert product is not None
    original_stock = product.available_quantity
    product_price = Decimal(product.price)

    order, _ = _create_pending_order(
        client, db_session, email="basket-checkout@example.com", quantity=2
    )

    assert re.fullmatch(r"ZAM-\d{8}-\d{6}", order["order_number"])
    assert order["status"] == "PENDING"
    assert order["items_count"] == 2
    assert Decimal(order["total_price"]) == product_price * 2

    db_session.refresh(product)
    assert product.available_quantity == original_stock - 2
    assert client.get("/api/v1/cart").json()["items"] == []

    orders_list = client.get("/api/v1/orders")
    assert orders_list.status_code == 200
    assert any(o["id"] == order["id"] for o in orders_list.json())

    order_details = client.get(f"/api/v1/orders/{order['id']}")
    assert order_details.status_code == 200
    assert order_details.json()["status"] == "PENDING"


def test_complete_order_updates_status_and_creates_notifications(client, db_session):
    email = "basket-complete@example.com"
    order, _ = _create_pending_order(client, db_session, email=email)
    key = f"complete-order-{order['id']}-1"

    resp = client.post(
        f"/api/v1/orders/{order['id']}/complete",
        headers={"Idempotency-Key": key},
    )
    assert resp.status_code == 200, resp.text
    assert resp.json()["status"] == "COMPLETED"

    processed = db_session.scalars(
        select(ProcessedCommandORM).where(
            ProcessedCommandORM.idempotency_key == key
        )
    ).all()
    assert len(processed) == 1
    assert processed[0].command_name == "CompleteOrderCommand"

    notifications = _get_order_notifications(db_session, order["order_number"])
    assert len(notifications) == 2
    assert {n.channel for n in notifications} == {
        NotificationChannel.EMAIL.value,
        NotificationChannel.PUSH.value,
    }
    email_notif = next(
        n for n in notifications if n.channel == NotificationChannel.EMAIL.value
    )
    push_notif = next(
        n for n in notifications if n.channel == NotificationChannel.PUSH.value
    )
    assert email_notif.recipient == email
    assert push_notif.recipient == "test"
    assert email_notif.status == NotificationStatus.PENDING.value
    assert push_notif.status == NotificationStatus.PENDING.value


def test_complete_order_is_idempotent_for_same_key(client, db_session):
    order, _ = _create_pending_order(
        client, db_session, email="basket-idempotent@example.com"
    )
    key = f"complete-order-{order['id']}-same"

    first = client.post(
        f"/api/v1/orders/{order['id']}/complete",
        headers={"Idempotency-Key": key},
    )
    second = client.post(
        f"/api/v1/orders/{order['id']}/complete",
        headers={"Idempotency-Key": key},
    )

    assert first.status_code == 200
    assert second.status_code == 200
    assert second.json()["status"] == "COMPLETED"
    assert len(_get_order_notifications(db_session, order["order_number"])) == 2

    processed = db_session.scalars(
        select(ProcessedCommandORM).where(
            ProcessedCommandORM.idempotency_key == key
        )
    ).all()
    assert len(processed) == 1


def test_complete_order_blocks_recompletion_with_different_key(client, db_session):
    order, _ = _create_pending_order(
        client, db_session, email="basket-statemachine@example.com"
    )
    first_key = f"complete-order-{order['id']}-first"
    second_key = f"complete-order-{order['id']}-second"

    first = client.post(
        f"/api/v1/orders/{order['id']}/complete",
        headers={"Idempotency-Key": first_key},
    )
    assert first.status_code == 200

    blocked = client.post(
        f"/api/v1/orders/{order['id']}/complete",
        headers={"Idempotency-Key": second_key},
    )
    assert blocked.status_code == 422, blocked.text
    assert len(_get_order_notifications(db_session, order["order_number"])) == 2

    rejected = db_session.scalars(
        select(ProcessedCommandORM).where(
            ProcessedCommandORM.idempotency_key == second_key
        )
    ).all()
    assert len(rejected) == 0


def test_complete_order_requires_login(client):
    resp = client.post(
        "/api/v1/orders/1/complete",
        headers={"Idempotency-Key": "unauth-key"},
    )
    assert resp.status_code == 401


def test_cancel_order_transitions_pending_and_blocks_terminal_states(client, db_session):
    order, _ = _create_pending_order(
        client, db_session, email="basket-cancel@example.com"
    )

    cancelled = client.post(f"/api/v1/orders/{order['id']}/cancel")
    assert cancelled.status_code == 200, cancelled.text
    assert cancelled.json()["status"] == "CANCELLED"

    # Ponowne anulowanie i zakończenie anulowanego zamówienia są zablokowane
    cancel_again = client.post(f"/api/v1/orders/{order['id']}/cancel")
    assert cancel_again.status_code == 422

    complete_cancelled = client.post(
        f"/api/v1/orders/{order['id']}/complete",
        headers={"Idempotency-Key": f"complete-cancelled-{order['id']}"},
    )
    assert complete_cancelled.status_code == 422


def test_dashboard_summary_aggregates_order_statuses(client, db_session):
    email = "basket-dashboard@example.com"
    _register_and_login(client, email)

    empty_summary = client.get("/api/v1/orders/dashboard/summary")
    assert empty_summary.status_code == 200
    assert empty_summary.json() == {
        "total_orders": 0,
        "pending_orders": 0,
        "completed_orders": 0,
        "cancelled_orders": 0,
        "last_order": None,
        "recent_orders": [],
    }

    product = db_session.scalar(select(ProductORM).order_by(ProductORM.id))
    assert product is not None

    def make_order():
        add_resp = client.post(
            "/api/v1/cart/items",
            json={"product_id": product.id, "quantity": 1},
        )
        assert add_resp.status_code == 201
        checkout_resp = client.post("/api/v1/cart/checkout")
        assert checkout_resp.status_code == 201
        return checkout_resp.json()

    order_completed = make_order()
    assert (
        client.post(
            f"/api/v1/orders/{order_completed['id']}/complete",
            headers={"Idempotency-Key": f"dash-complete-{order_completed['id']}"},
        ).status_code
        == 200
    )

    order_cancelled = make_order()
    assert (
        client.post(f"/api/v1/orders/{order_cancelled['id']}/cancel").status_code
        == 200
    )

    order_pending = make_order()

    summary_resp = client.get("/api/v1/orders/dashboard/summary")
    assert summary_resp.status_code == 200, summary_resp.text
    summary = summary_resp.json()

    assert summary["total_orders"] == 3
    assert summary["pending_orders"] == 1
    assert summary["completed_orders"] == 1
    assert summary["cancelled_orders"] == 1
    assert summary["last_order"]["id"] == order_pending["id"]
    assert len(summary["recent_orders"]) == 3

