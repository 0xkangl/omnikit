import { ReactNode } from "react";

interface BadgeProps {
  children: ReactNode;
  variant?: "default" | "cyan" | "purple" | "danger" | "success" | "warning";
  className?: string;
}

const variantStyles: Record<NonNullable<BadgeProps["variant"]>, string> = {
  default: "bg-bg-rail text-fg-secondary border-border-grid",
  cyan: "bg-bg-plate text-success border-success/40",
  success: "bg-bg-plate text-success border-success/40",
  purple: "bg-bg-plate text-info border-info/40",
  warning: "bg-bg-plate text-warning border-warning/40",
  danger: "bg-bg-plate text-danger border-danger/45",
};

export function Badge({ children, variant = "default", className = "" }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-[2px] border px-1.5 py-0.5 font-mono text-[0.8125rem] font-medium leading-tight ${variantStyles[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
