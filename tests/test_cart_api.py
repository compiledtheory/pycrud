import re
from decimal import Decimal

from sqlalchemy import select

from app.REST.model.products.product_orm import ProductORM
from app.identity.model.user_orm import UserORM
from app.identity.service.password_hasher import hash_password


def _create_logged_in_user(client, db_session, email="cart-user@example.com"):
    db_session.add(
        UserORM(email=email, password_hash=hash_password("Passw0rd!"))
    )
    db_session.commit()
    response = client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": "Passw0rd!"},
    )
    assert response.status_code == 200


def test_cart_checkout_and_order_history(client, db_session):
    _create_logged_in_user(client, db_session)
    product = db_session.scalar(select(ProductORM).order_by(ProductORM.id))
    assert product is not None
    original_stock = product.available_quantity
    product_id = product.id
    product_name = product.name
    product_category_id = product.category_id
    product_price = Decimal(product.price)

    added = client.post(
        "/api/v1/cart/items",
        json={"product_id": product_id, "quantity": 1},
    )
    assert added.status_code == 201, added.text
    added_again = client.post(
        "/api/v1/cart/items",
        json={"product_id": product_id, "quantity": 1},
    )
    assert added_again.status_code == 201, added_again.text
    assert len(added_again.json()["items"]) == 1
    assert added_again.json()["items"][0]["quantity"] == 2
    cart_item_id = added.json()["items"][0]["id"]
    assert added_again.json()["items"][0]["quantity"] == 2
    assert Decimal(added_again.json()["total_price"]) == product_price * 2

    updated = client.patch(
        f"/api/v1/cart/items/{cart_item_id}",
        json={"quantity": 3},
    )
    assert updated.status_code == 200, updated.text

    checkout = client.post("/api/v1/cart/checkout")
    assert checkout.status_code == 201, checkout.text
    order = checkout.json()
    assert re.fullmatch(r"ZAM-\d{8}-\d{6}", order["order_number"])
    assert order["items_count"] == 3
    assert Decimal(order["total_price"]) == product_price * 3
    assert order["items"][0]["product_id"] == product_id
    assert order["items"][0]["name"] == product_name
    assert order["items"][0]["category_id"] == product_category_id
    assert order["items"][0]["quantity"] == 3

    db_session.refresh(product)
    assert product.available_quantity == original_stock - 3
    empty_cart = client.get("/api/v1/cart")
    assert empty_cart.json()["items"] == []
    add_after_checkout = client.post(
        "/api/v1/cart/items",
        json={"product_id": product_id, "quantity": 1},
    )
    assert add_after_checkout.status_code == 201
    delete_response = client.delete(
        f"/api/v1/cart/items/{add_after_checkout.json()['items'][0]['id']}"
    )
    assert delete_response.status_code == 200
    assert delete_response.json()["items"] == []

    order_list = client.get("/api/v1/orders")
    assert order_list.status_code == 200
    assert [entry["id"] for entry in order_list.json()] == [order["id"]]
    order_detail = client.get(f"/api/v1/orders/{order['id']}")
    assert order_detail.status_code == 200
    assert order_detail.json()["order_number"] == order["order_number"]


def test_cart_rejects_non_integer_nonpositive_and_excess_quantity(client, db_session):
    _create_logged_in_user(client, db_session, "cart-validation@example.com")
    product = db_session.scalar(select(ProductORM).order_by(ProductORM.id))
    assert product is not None

    for quantity in (0, -1, 1.5):
        response = client.post(
            "/api/v1/cart/items",
            json={"product_id": product.id, "quantity": quantity},
        )
        assert response.status_code == 422

    too_many = client.post(
        "/api/v1/cart/items",
        json={
            "product_id": product.id,
            "quantity": product.available_quantity + 1,
        },
    )
    assert too_many.status_code == 409


def test_cart_endpoints_require_login(client):
    assert client.get("/api/v1/cart").status_code == 401
    assert client.get("/api/v1/orders").status_code == 401