from datetime import datetime

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    String,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.REST.data.database import Base
from app.cart.model.cart_status import CartStatus
from app.identity.model.user_orm import UserORM
from app.REST.model.products.product_orm import ProductORM


class CartDraftORM(Base):
    __tablename__ = "cart_drafts"
    __table_args__ = (UniqueConstraint("user_id", name="uq_cart_draft_user"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.current_timestamp()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.current_timestamp()
    )

    items: Mapped[list["CartDraftItemORM"]] = relationship(
        back_populates="draft",
        cascade="all, delete-orphan",
        lazy="selectin",
    )
    user: Mapped[UserORM] = relationship(foreign_keys=[user_id])


class CartDraftItemORM(Base):
    __tablename__ = "cart_draft_items"
    __table_args__ = (
        UniqueConstraint("draft_id", "item_id", name="uq_cart_draft_item"),
        CheckConstraint("quantity > 0", name="ck_cart_draft_item_quantity_positive"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    draft_id: Mapped[int] = mapped_column(
        ForeignKey("cart_drafts.id", ondelete="CASCADE"), nullable=False
    )
    item_id: Mapped[int] = mapped_column(
        ForeignKey("product.id", ondelete="CASCADE"), nullable=False
    )
    quantity: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.current_timestamp()
    )

    draft: Mapped[CartDraftORM] = relationship(back_populates="items")
    product: Mapped[ProductORM] = relationship()


class CartBatchORM(Base):
    __tablename__ = "cart_batches"
    __table_args__ = (CheckConstraint("items_count > 0", name="ck_cart_batch_items_count_positive"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    cart_number: Mapped[str] = mapped_column(String, nullable=False, unique=True)
    status: Mapped[str] = mapped_column(
        String, nullable=False, default=CartStatus.PENDING.value
    )
    items_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    total_price: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False, default=0)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.current_timestamp()
    )

    items: Mapped[list["CartItemORM"]] = relationship(
        back_populates="cart",
        cascade="all, delete-orphan",
        lazy="selectin",
    )
    user: Mapped[UserORM] = relationship(foreign_keys=[user_id])


class CartItemORM(Base):
    __tablename__ = "cart_items"
    __table_args__ = (CheckConstraint("quantity > 0", name="ck_cart_item_quantity_positive"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    cart_id: Mapped[int] = mapped_column(
        ForeignKey("cart_batches.id", ondelete="CASCADE"), nullable=False
    )
    item_id: Mapped[int] = mapped_column(
        ForeignKey("product.id", ondelete="RESTRICT"), nullable=False
    )
    quantity: Mapped[int] = mapped_column(Integer, nullable=False)
    item_name: Mapped[str] = mapped_column(String, nullable=False)
    item_category: Mapped[int] = mapped_column(Integer, nullable=False)
    item_price: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)

    cart: Mapped[CartBatchORM] = relationship(back_populates="items")
    product: Mapped[ProductORM] = relationship()
