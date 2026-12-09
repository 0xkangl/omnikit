import { ButtonHTMLAttributes, forwardRef } from "react";

type ButtonVariant =
  | "primary"
  | "secondary"
  | "danger"
  | "outline"
  | "outline-blue"
  | "outline-cyan"
  | "outline-purple"
  | "ghost";
type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    "bg-cta-bg text-cta-fg border border-cta-bg hover:opacity-90",
  secondary:
    "bg-bg-plate text-fg-primary border border-border-control bevel-cap hover:bg-bg-rail",
  danger:
    "bg-bg-plate text-danger border border-danger/60 hover:border-danger hover:bg-bg-rail",
  outline:
    "bg-bg-plate text-fg-primary border border-border-control hover:bg-bg-rail",
  "outline-blue":
    "bg-bg-plate text-fg-primary border border-border-control hover:bg-bg-rail",
  "outline-cyan":
    "bg-bg-plate text-fg-primary border border-border-control hover:border-signal-accent hover:bg-bg-rail",
  "outline-purple":
    "bg-bg-plate text-fg-primary border border-border-control hover:bg-bg-rail",
  ghost:
    "bg-transparent text-fg-secondary border border-transparent hover:border-border-grid hover:bg-bg-rail hover:text-fg-primary",
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: "min-h-[1.875rem] px-2.5 py-1 text-[0.8125rem] rounded-[3px]",
  md: "min-h-[2.125rem] px-3.5 py-1.5 text-[0.875rem] rounded-[3px]",
  lg: "min-h-[2.375rem] px-4 py-2 text-[0.875rem] rounded-[3px]",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "primary", size = "md", type = "button", className = "", disabled, children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={`inline-flex items-center justify-center gap-1.5 font-medium whitespace-nowrap transition-[background-color,border-color,color,opacity] duration-100 cursor-pointer disabled:opacity-40 disabled:pointer-events-none ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
        disabled={disabled}
        {...props}
      >
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";
