from app.identity.model.user_orm import UserORM
from app.identity.service.password_hasher import hash_password


def test_login_me_and_logout_flow(client, db_session):
    db_session.add(
        UserORM(
            email="identity-test@example.com",
            password_hash=hash_password("Passw0rd!"),
        )
    )
    db_session.commit()

    login_response = client.post(
        "/api/v1/auth/login",
        json={"email": "identity-test@example.com", "password": "Passw0rd!"},
    )

    assert login_response.status_code == 200
    assert login_response.json()["user"]["email"] == "identity-test@example.com"
    assert "password_hash" not in login_response.json()["user"]
    assert login_response.cookies.get("auth_token")

    me_response = client.get("/api/v1/auth/me")
    assert me_response.status_code == 200
    assert me_response.json()["email"] == "identity-test@example.com"

    logout_response = client.post("/api/v1/auth/logout")
    assert logout_response.status_code == 204

    assert client.get("/api/v1/auth/me").status_code == 401


def test_login_rejects_invalid_password(client, db_session):
    db_session.add(
        UserORM(
            email="identity-invalid@example.com",
            password_hash=hash_password("Passw0rd!"),
        )
    )
    db_session.commit()

    response = client.post(
        "/api/v1/auth/login",
        json={"email": "identity-invalid@example.com", "password": "wrong"},
    )

    assert response.status_code == 401


def test_register_creates_user_and_session_cookie(client):
    response = client.post(
        "/api/v1/auth/register",
        json={"email": "new-user@example.com", "password": "Passw0rd!"},
    )

    assert response.status_code == 201
    assert response.json()["user"]["email"] == "new-user@example.com"
    assert "password_hash" not in response.json()["user"]
    assert response.cookies.get("auth_token")
    assert response.cookies["auth_token"]
    assert client.get("/api/v1/auth/me").status_code == 200


def test_register_rejects_duplicate_email_and_weak_password(client, db_session):
    db_session.add(
        UserORM(
            email="already-registered@example.com",
            password_hash=hash_password("Passw0rd!"),
        )
    )
    db_session.commit()

    duplicate = client.post(
        "/api/v1/auth/register",
        json={"email": "ALREADY-REGISTERED@example.com", "password": "Other123!"},
    )
    weak_password = client.post(
        "/api/v1/auth/register",
        json={"email": "weak-password@example.com", "password": "short"},
    )

    assert duplicate.status_code == 409
    assert weak_password.status_code == 422