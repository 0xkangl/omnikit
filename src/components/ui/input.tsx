import {
  InputHTMLAttributes,
  TextareaHTMLAttributes,
  SelectHTMLAttributes,
  forwardRef,
  ReactNode,
  useId,
} from "react";
import { ChevronDown } from "lucide-react";

export const StyledInput = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement> & { label?: ReactNode }
>(({ label, className = "", id: externalId, ...props }, ref) => {
  const generatedId = useId();
  const id = externalId ?? generatedId;
  return (
    <div>
      {label && (
        <label htmlFor={id} className="block text-[0.8125rem] font-medium text-fg-secondary mb-1">
          {label}
        </label>
      )}
      <input
        ref={ref}
        id={id}
        className={`w-full rounded-[3px] border border-border-control bg-bg-readout px-3 py-1.5 text-[0.875rem] text-fg-primary placeholder:text-fg-muted buffer-well transition-[border-color,box-shadow] duration-100 focus:border-signal-accent focus:shadow-input-focus focus:outline-none ${className}`}
        {...props}
      />
    </div>
  );
});
StyledInput.displayName = "StyledInput";

export const StyledTextarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: ReactNode }
>(({ label, className = "", id: externalId, ...props }, ref) => {
  const generatedId = useId();
  const id = externalId ?? generatedId;
  return (
    <div>
      {label && (
        <label htmlFor={id} className="block text-[0.8125rem] font-medium text-fg-secondary mb-1">
          {label}
        </label>
      )}
      <textarea
        ref={ref}
        id={id}
        className={`w-full rounded-[3px] border border-border-control bg-bg-readout px-3 py-2 text-[0.875rem] text-fg-primary placeholder:text-fg-muted buffer-well transition-[border-color,box-shadow] duration-100 focus:border-signal-accent focus:shadow-input-focus focus:outline-none resize-y ${className}`}
        {...props}
      />
    </div>
  );
});
StyledTextarea.displayName = "StyledTextarea";

export const StyledSelect = forwardRef<
  HTMLSelectElement,
  SelectHTMLAttributes<HTMLSelectElement> & { label?: ReactNode }
>(({ label, className = "", children, id: externalId, ...props }, ref) => {
  const generatedId = useId();
  const id = externalId ?? generatedId;
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className="block text-[0.8125rem] font-medium text-fg-secondary mb-1">
          {label}
        </label>
      )}
      <div className="relative">
        <select
          ref={ref}
          id={id}
          className={`w-full appearance-none rounded-[3px] border border-border-control bg-bg-plate px-3 py-1.5 pr-8 text-[0.875rem] text-fg-primary bevel-cap transition-[border-color,box-shadow] duration-100 focus:border-signal-accent focus:shadow-input-focus focus:outline-none ${className}`}
          {...props}
        >
          {children}
        </select>
        <span className="select-arrow text-fg-muted pointer-events-none">
          <ChevronDown size={14} aria-hidden="true" />
        </span>
      </div>
    </div>
  );
});
StyledSelect.displayName = "StyledSelect";

interface StyledCheckboxProps extends InputHTMLAttributes<HTMLInputElement> {
  label: ReactNode;
}

export function StyledCheckbox({ label, className = "", ...props }: StyledCheckboxProps) {
  return (
    <label className={`inline-flex items-center gap-2 cursor-pointer select-none ${className}`}>
      <input
        type="checkbox"
        className="h-4 w-4 rounded-[2px] border-border-control bg-bg-readout cursor-pointer"
        {...props}
      />
      <span className="text-[0.8125rem] text-fg-secondary">{label}</span>
    </label>
  );
}
