import React from "react";

export interface ListRowProps {
  children: React.ReactNode;
  actions?: React.ReactNode;
}

export function ListRow({
  children,
  actions,
}: ListRowProps): React.ReactElement {
  return (
    <article className="list-row">
      <section className="list-row-content">{children}</section>
      {actions && <aside className="list-row-actions">{actions}</aside>}
    </article>
  );
}
