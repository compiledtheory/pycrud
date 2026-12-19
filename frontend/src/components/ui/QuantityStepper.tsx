import React from "react";

import { Button } from "./Button";

export interface QuantityStepperProps {
  quantity: number;
  disableDecrement?: boolean;
  disableIncrement?: boolean;
  disabled?: boolean;
  onDecrement: () => void;
  onIncrement: () => void;
}

export function QuantityStepper({
  quantity,
  disableDecrement = false,
  disableIncrement = false,
  disabled = false,
  onDecrement,
  onIncrement,
}: QuantityStepperProps): React.ReactElement {
  return (
    <fieldset className="quantity-stepper" disabled={disabled}>
      <Button
        variant="secondary"
        disabled={disabled || disableDecrement}
        onClick={onDecrement}
      >
        -
      </Button>
      <output className="quantity-value" aria-label="Aktualna ilość">
        {quantity}
      </output>
      <Button
        variant="secondary"
        disabled={disabled || disableIncrement}
        onClick={onIncrement}
      >
        +
      </Button>
    </fieldset>
  );
}
