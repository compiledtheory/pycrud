import React from "react";

export interface FormFieldProps {
  id: string;
  label: string;
  type?: "text" | "email" | "password" | "number";
  value: string;
  placeholder?: string;
  autoComplete?: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}

export function FormField({
  id,
  label,
  type = "text",
  value,
  placeholder,
  autoComplete,
  disabled = false,
  onChange,
}: FormFieldProps): React.ReactElement {
  return (
    <p className="form-field">
      <label htmlFor={id} className="form-label">
        {label}
      </label>
      <input
        id={id}
        type={type}
        className="form-input"
        value={value}
        placeholder={placeholder}
        autoComplete={autoComplete}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      />
    </p>
  );
}
