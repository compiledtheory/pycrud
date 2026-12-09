import React from "react";

export interface DataListProps<T> {
  items: T[];
  getKey: (item: T) => string | number;
  renderItem: (item: T) => React.ReactNode;
}

export function DataList<T>({
  items,
  getKey,
  renderItem,
}: DataListProps<T>): React.ReactElement {
  return (
    <ul className="data-list">
      {items.map((item) => (
        <li key={getKey(item)} className="data-list-item">
          {renderItem(item)}
        </li>
      ))}
    </ul>
  );
}
