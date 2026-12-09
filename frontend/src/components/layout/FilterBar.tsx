import React from "react";

export interface FilterBarProps {
  children: React.ReactNode;
}

export function FilterBar({ children }: FilterBarProps): React.ReactElement {
  return <section className="filter-bar">{children}</section>;
}
