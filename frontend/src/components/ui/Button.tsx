import React from "react";

export type ButtonVariant = "primary" | "secondary" | "danger";

export interface ButtonProps {
  type?: "button" | "submit" | "reset";
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  loadingText?: string;
  onClick?: () => void;
  children: React.ReactNode;
}

export function Button({
  type = "button",
  variant = "primary",
  disabled = false,
  loading = false,
  loadingText,
  onClick,
  children,
}: ButtonProps): React.ReactElement {
  return (
    <button
      type={type}
      className={`btn btn-${variant}`}
      disabled={disabled || loading}
      onClick={onClick}
    >
      {loading && loadingText ? loadingText : children}
    </button>
  );
}
