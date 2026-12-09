import React from "react";

export interface LoadingStateProps {
  message?: string;
}

export function LoadingState({
  message = "Ładowanie danych...",
}: LoadingStateProps): React.ReactElement {
  return (
    <section className="state-box" aria-busy="true">
      <p>{message}</p>
    </section>
  );
}
