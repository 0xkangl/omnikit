import { type ReactNode, type Ref, useId } from "react";

const STICKY_HEADER_HEIGHT = 44;

export function scrollElementBelowHeader(el: HTMLElement | null) {
  if (!el || typeof window === "undefined") return;
  const rect = el.getBoundingClientRect();
  if (rect.top < STICKY_HEADER_HEIGHT) {
    window.scrollTo({
      top: Math.max(0, window.scrollY + rect.top - STICKY_HEADER_HEIGHT),
      behavior: "instant",
    });
  }
}

export function WorkbenchFrame({
  children,
  className = "",
  ref,
}: {
  children: ReactNode;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}) {
  return (
    <div ref={ref} className={`machined-frame ${className}`}>
      {children}
    </div>
  );
}

export function ControlDeck({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2 bg-bg-rail border-b border-border-grid px-3 py-2 ${className}`}
    >
      {children}
    </div>
  );
}

export function PaneFrame({
  label,
  labelId,
  htmlFor,
  meta,
  actions,
  active = false,
  variant = "input",
  children,
  footer,
  className = "",
}: {
  label: ReactNode;
  labelId?: string;
  htmlFor?: string;
  meta?: ReactNode;
  actions?: ReactNode;
  active?: boolean;
  variant?: "input" | "output";
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  const surfaceClass =
    variant === "input" ? "buffer-well" : "bg-bg-plate";
  return (
    <section
      aria-labelledby={labelId}
      className={`flex min-w-0 flex-col ${surfaceClass} ${className}`}
    >
      <header className="flex min-h-[2.25rem] flex-wrap items-center justify-between gap-2 border-b border-border-grid bg-bg-plate px-3 py-1">
        <div className="flex min-w-0 items-center gap-2">
          {active && (
            <span
              className="inline-block h-1.5 w-1.5 shrink-0 bg-signal-accent"
              aria-hidden="true"
            />
          )}
          <h2
            id={labelId}
            className="text-[0.8125rem] font-semibold text-fg-primary"
          >
            {htmlFor ? <label htmlFor={htmlFor}>{label}</label> : label}
          </h2>
          {meta && (
            <span className="font-mono text-[0.8125rem] text-fg-muted truncate">
              {meta}
            </span>
          )}
        </div>
        {actions && (
          <div className="flex flex-wrap items-center gap-1">{actions}</div>
        )}
      </header>
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
      {footer && (
        <div className="border-t border-border-grid bg-bg-plate px-3 py-1.5">
          {footer}
        </div>
      )}
    </section>
  );
}

export interface SwitchOption<T extends string | number> {
  value: T;
  label: ReactNode;
  disabled?: boolean;
  title?: string;
}

export function SwitchTrack<T extends string | number>({
  options,
  value,
  onChange,
  ariaLabel,
  role = "radiogroup",
  className = "",
}: {
  options: SwitchOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel?: string;
  role?: "radiogroup" | "group";
  className?: string;
}) {
  return (
    <div
      role={role}
      aria-label={ariaLabel}
      className={`inline-flex flex-wrap items-center gap-0.5 rounded-[3px] border border-border-grid bg-bg-chassis p-0.5 ${className}`}
    >
      {options.map((option) => {
        const selected = option.value === value;
        const itemRole = role === "radiogroup" ? "radio" : undefined;
        return (
          <button
            key={String(option.value)}
            type="button"
            role={itemRole}
            aria-checked={role === "radiogroup" ? selected : undefined}
            aria-pressed={role === "group" ? selected : undefined}
            disabled={option.disabled}
            title={option.title}
            onClick={() => onChange(option.value)}
            className={`min-h-[1.75rem] rounded-[2px] px-2.5 py-1 text-[0.8125rem] font-medium whitespace-nowrap transition-[background-color,color] duration-100 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              selected
                ? "bg-bg-plate text-fg-primary bevel-cap"
                : "text-fg-secondary hover:text-fg-primary"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export function RangeNumberInput({
  label,
  min,
  max,
  step = 1,
  value,
  onChange,
  unit,
  hideLabel = false,
  className = "",
}: {
  label: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  onChange: (next: number) => void;
  unit?: string;
  hideLabel?: boolean;
  className?: string;
}) {
  const sliderId = useId();
  const numberId = useId();

  function clamp(raw: number) {
    if (!Number.isFinite(raw)) return min;
    return Math.min(max, Math.max(min, raw));
  }

  return (
    <div className={`flex flex-wrap items-center justify-between gap-3 ${className}`}>
      <label
        htmlFor={sliderId}
        className={hideLabel ? "sr-only" : "text-[0.875rem] font-medium text-fg-secondary"}
      >
        {label}
      </label>
      <div className={`flex flex-1 min-w-[11rem] ${hideLabel ? "max-w-none" : "max-w-[18rem]"} items-center gap-2.5`}>
        <input
          id={sliderId}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          aria-label={label}
          onChange={(event) => onChange(clamp(Number(event.target.value)))}
          className="instrument-range flex-1"
        />
        <div className="flex items-center gap-1">
          <input
            id={numberId}
            type="number"
            min={min}
            max={max}
            step={step}
            value={value}
            aria-label={`${label} value`}
            onChange={(event) => {
              const parsed = Number(event.target.value);
              if (!Number.isNaN(parsed)) onChange(clamp(parsed));
            }}
            className="w-16 rounded-[3px] border border-border-control bg-bg-readout px-2 py-1 text-center font-mono text-[0.8125rem] font-medium text-fg-primary buffer-well focus:border-signal-accent focus:outline-none"
          />
          {unit && (
            <span className="font-mono text-[0.8125rem] text-fg-muted">
              {unit}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export function MicroButton({
  children,
  onClick,
  disabled,
  title,
  ariaLabel,
  active,
  danger,
  className = "",
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  title?: string;
  ariaLabel?: string;
  active?: boolean;
  danger?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={ariaLabel}
      className={`inline-flex min-h-[1.75rem] items-center gap-1 rounded-[2px] border px-2 py-0.5 text-[0.8125rem] font-medium transition-[background-color,border-color,color] duration-100 cursor-pointer disabled:opacity-40 disabled:pointer-events-none ${
        danger
          ? "border-transparent text-danger hover:border-danger/40 hover:bg-bg-rail"
          : active
            ? "border-border-control bg-bg-readout text-fg-primary bevel-cap"
            : "border-transparent text-fg-secondary hover:border-border-grid hover:bg-bg-rail hover:text-fg-primary"
      } ${className}`}
    >
      {children}
    </button>
  );
}
