import React from "react";

export interface StatItem {
  label: string;
  value: number | string;
}

export interface StatGridProps {
  items: StatItem[];
}

export function StatGrid({ items }: StatGridProps): React.ReactElement {
  return (
    <section className="stat-grid">
      {items.map((item) => (
        <article key={item.label} className="stat-card">
          <span className="stat-label">{item.label}</span>
          <strong className="stat-value">{item.value}</strong>
        </article>
      ))}
    </section>
  );
}
