import React from "react";

export interface ErrorStateProps {
  message?: string;
}

export function ErrorState({
  message = "Wystąpił błąd.",
}: ErrorStateProps): React.ReactElement {
  return (
    <section className="state-box error-box" role="alert">
      <p>{message}</p>
    </section>
  );
}
