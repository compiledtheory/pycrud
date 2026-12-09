from fastapi import APIRouter, Cookie, Depends, Header, HTTPException, Path, status
from sqlalchemy.orm import Session

from app.REST.data.database import get_db
from app.cart.model.cart_schema import (
    CartItemCreate,
    CartItemQuantityUpdate,
    CartResponse,
    DashboardSummaryResponse,
    OrderResponse,
)
from app.cart.service import cart_query_service, cart_service, dashboard_query_service
from app.cart.service.cancel_order_command import CancelOrderCommand
from app.cart.service.cancel_order_handler import handle_cancel_order
from app.cart.service.cart_errors import (
    CartNotFoundError,
    CartValidationError,
    InsufficientStockError,
    ProductNotFoundError,
)
from app.cart.service.complete_order_command import CompleteOrderCommand
from app.cart.service.complete_order_handler import handle_complete_order
from app.cart.service.confirm_cart_command import ConfirmCartCommand
from app.cart.service.confirm_cart_handler import handle_confirm_cart
from app.identity.model.user_orm import UserORM
from app.identity.service.auth_errors import AuthorizationError
from app.identity.service.auth_service import get_current_user

router = APIRouter(tags=["Cart and Orders"])


def get_authenticated_user(
    auth_token: str | None = Cookie(default=None),
    db: Session = Depends(get_db),
) -> UserORM:
    if auth_token is None:
        raise HTTPException(status_code=401, detail="Brak aktywnej sesji.")
    try:
        return get_current_user(db, auth_token)
    except AuthorizationError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc


def _raise_cart_error(exc: Exception) -> None:
    if isinstance(exc, ProductNotFoundError | CartNotFoundError):
        code = status.HTTP_404_NOT_FOUND
    elif isinstance(exc, InsufficientStockError):
        code = status.HTTP_409_CONFLICT
    else:
        code = status.HTTP_422_UNPROCESSABLE_ENTITY
    raise HTTPException(status_code=code, detail=str(exc)) from exc


@router.get("/cart", response_model=CartResponse)
def get_cart_endpoint(
    user: UserORM = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    return cart_service.get_cart(db, user.id)


@router.post(
    "/cart/items",
    response_model=CartResponse,
    status_code=status.HTTP_201_CREATED,
)
def add_cart_item_endpoint(
    payload: CartItemCreate,
    user: UserORM = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    try:
        return cart_service.add_item(db, user.id, payload.product_id, payload.quantity)
    except (ProductNotFoundError, InsufficientStockError, CartValidationError) as exc:
        _raise_cart_error(exc)


@router.patch("/cart/items/{item_id}", response_model=CartResponse)
def update_cart_item_endpoint(
    item_id: int,
    payload: CartItemQuantityUpdate,
    user: UserORM = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    try:
        return cart_service.update_item_quantity(
            db, user.id, item_id, payload.quantity
        )
    except (
        CartNotFoundError,
        ProductNotFoundError,
        InsufficientStockError,
        CartValidationError,
    ) as exc:
        _raise_cart_error(exc)


@router.delete("/cart/items/{item_id}", response_model=CartResponse)
def delete_cart_item_endpoint(
    item_id: int,
    user: UserORM = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    try:
        return cart_service.remove_item(db, user.id, item_id)
    except CartNotFoundError as exc:
        _raise_cart_error(exc)


@router.post(
    "/cart/checkout",
    response_model=OrderResponse,
    status_code=status.HTTP_201_CREATED,
)
def checkout_endpoint(
    user: UserORM = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    try:
        return handle_confirm_cart(db, ConfirmCartCommand(user_id=user.id))
    except (
        CartValidationError,
        ProductNotFoundError,
        InsufficientStockError,
    ) as exc:
        _raise_cart_error(exc)


@router.get("/orders", response_model=list[OrderResponse])
def list_orders_endpoint(
    user: UserORM = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    return cart_query_service.list_orders(db, user.id)


@router.get("/orders/dashboard/summary", response_model=DashboardSummaryResponse)
def get_dashboard_summary_endpoint(
    user: UserORM = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    return dashboard_query_service.get_dashboard_summary(db, user.id)


@router.get("/orders/{order_id}", response_model=OrderResponse)
def get_order_endpoint(
    order_id: int,
    user: UserORM = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    try:
        return cart_query_service.get_order(db, user.id, order_id)
    except CartNotFoundError as exc:
        _raise_cart_error(exc)


@router.post(
    "/orders/{order_id}/complete",
    response_model=OrderResponse,
    status_code=status.HTTP_200_OK,
)
def complete_order_endpoint(
    order_id: int = Path(..., gt=0),
    idempotency_key: str = Header(..., alias="Idempotency-Key"),
    user: UserORM = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    command = CompleteOrderCommand(
        user_id=user.id,
        order_id=order_id,
        idempotency_key=idempotency_key,
        completed_by=user.email,
        source="API",
        notify_email=True,
        notify_push=True,
        note="Zamówienie zakończone przez użytkownika.",
    )
    try:
        return handle_complete_order(db, command)
    except (CartNotFoundError, CartValidationError) as exc:
        _raise_cart_error(exc)


@router.post(
    "/orders/{order_id}/cancel",
    response_model=OrderResponse,
    status_code=status.HTTP_200_OK,
)
def cancel_order_endpoint(
    order_id: int = Path(..., gt=0),
    user: UserORM = Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    command = CancelOrderCommand(
        user_id=user.id,
        order_id=order_id,
        reason="Zamówienie anulowane przez użytkownika.",
    )
    try:
        return handle_cancel_order(db, command)
    except (CartNotFoundError, CartValidationError) as exc:
        _raise_cart_error(exc)
