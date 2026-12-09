import React from "react";

export interface PageLayoutProps {
  title?: string;
  children: React.ReactNode;
}

export function PageLayout({
  title,
  children,
}: PageLayoutProps): React.ReactElement {
  return (
    <main className="page">
      {title && <h1 className="page-title">{title}</h1>}
      {children}
    </main>
  );
}
