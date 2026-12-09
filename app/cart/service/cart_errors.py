class CartError(Exception):
    """Base exception for cart business rules."""


class CartValidationError(CartError):
    """Raised when a cart operation violates a business rule."""


class CartNotFoundError(CartError):
    """Raised when a requested cart item or order is not found."""


class ProductNotFoundError(CartError):
    """Raised when a product does not exist."""


class InsufficientStockError(CartError):
    """Raised when requested product quantity exceeds available stock."""
