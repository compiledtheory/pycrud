import React from "react";

export interface InfoBoxProps {
  children: React.ReactNode;
}

export function InfoBox({ children }: InfoBoxProps): React.ReactElement {
  return <section className="state-box info-box">{children}</section>;
}
