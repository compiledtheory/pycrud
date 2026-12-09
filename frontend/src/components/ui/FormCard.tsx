import React from "react";

import { Card } from "../layout/Card";
import { Button } from "./Button";
import { ErrorState } from "./ErrorState";

export interface FormCardProps {
  title: string;
  submitLabel: string;
  loadingLabel: string;
  loading: boolean;
  error: string;
  onSubmit: () => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

export function FormCard({
  title,
  submitLabel,
  loadingLabel,
  loading,
  error,
  onSubmit,
  footer,
  children,
}: FormCardProps): React.ReactElement {
  function handleSubmit(event: React.FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    onSubmit();
  }

  return (
    <Card title={title} narrow>
      <form className="form" onSubmit={handleSubmit} noValidate>
        {children}
        {error && <ErrorState message={error} />}
        <Button type="submit" loading={loading} loadingText={loadingLabel}>
          {submitLabel}
        </Button>
      </form>
      {footer && <footer className="form-footer">{footer}</footer>}
    </Card>
  );
}
