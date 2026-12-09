import React from "react";

export interface StatusBadgeProps {
  status: string;
}

export function StatusBadge({ status }: StatusBadgeProps): React.ReactElement {
  const normalized = status.toLowerCase();
  return (
    <span className={`status-badge status-${normalized}`}>{status}</span>
  );
}
