import React from "react";

export interface EmptyStateProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function EmptyState({
  title,
  description,
  action,
}: EmptyStateProps): React.ReactElement {
  return (
    <section className="empty-state">
      <p className="empty-state-title">
        <strong>{title}</strong>
      </p>
      {description && <p className="empty-state-desc">{description}</p>}
      {action && <p className="empty-state-action">{action}</p>}
    </section>
  );
}
