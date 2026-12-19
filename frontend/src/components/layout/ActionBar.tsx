import React from "react";

export interface ActionBarProps {
  children: React.ReactNode;
}

export function ActionBar({ children }: ActionBarProps): React.ReactElement {
  return <footer className="actions-bar">{children}</footer>;
}
