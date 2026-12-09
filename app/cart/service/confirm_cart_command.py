from dataclasses import dataclass


@dataclass(frozen=True)
class ConfirmCartCommand:
    user_id: int

