import { KeyboardEvent, ReactNode } from "react";

interface CardProps {
  children: ReactNode;
  className?: string;
  hover?: boolean;
  onClick?: () => void;
}

export function Card({ children, className = "", hover = false, onClick }: CardProps) {
  function handleKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (!onClick) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onClick();
    }
  }

  return (
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions -- conditional role/tabIndex/onKeyDown applied when onClick is present
    <div
      onClick={onClick}
      onKeyDown={onClick ? handleKeyDown : undefined}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      className={`
        group relative bg-bg-surface border border-border-default rounded-lg p-4
        transition-colors duration-150
        ${hover ? "hover:border-accent-cyan cursor-pointer" : ""}
        ${className}
      `}
    >
      {children}
    </div>
  );
}
