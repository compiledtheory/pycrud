import React from "react";

export interface CardProps {
  title?: string;
  wide?: boolean;
  narrow?: boolean;
  children: React.ReactNode;
}

export function Card({
  title,
  wide = false,
  narrow = false,
  children,
}: CardProps): React.ReactElement {
  const classes = ["card"];
  if (wide) classes.push("card-wide");
  if (narrow) classes.push("card-narrow");

  return (
    <section className={classes.join(" ")}>
      {title && <h2 className="card-title">{title}</h2>}
      {children}
    </section>
  );
}
