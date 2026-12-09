import React from "react";

import { Button } from "./Button";

export interface QuantityActionProps {
  inputId: string;
  quantity: number;
  min?: number;
  max?: number;
  disabled?: boolean;
  loading?: boolean;
  buttonLabel: string;
  disabledLabel?: string;
  onQuantityChange: (quantity: number) => void;
  onSubmit: () => void;
}

export function QuantityAction({
  inputId,
  quantity,
  min = 1,
  max,
  disabled = false,
  loading = false,
  buttonLabel,
  disabledLabel,
  onQuantityChange,
  onSubmit,
}: QuantityActionProps): React.ReactElement {
  function handleInputChange(event: React.ChangeEvent<HTMLInputElement>): void {
    const parsed = Number.parseInt(event.target.value, 10);
    onQuantityChange(Number.isNaN(parsed) ? min : Math.max(min, parsed));
  }

  return (
    <fieldset className="quantity-action" disabled={disabled || loading}>
      <input
        id={inputId}
        type="number"
        className="form-input quantity-input"
        min={min}
        max={max}
        value={quantity}
        aria-label="Ilość"
        onChange={handleInputChange}
      />
      <Button
        disabled={disabled}
        loading={loading}
        loadingText="Dodawanie..."
        onClick={onSubmit}
      >
        {disabled && disabledLabel ? disabledLabel : buttonLabel}
      </Button>
    </fieldset>
  );
}
