import { createContext, useContext, useState, ReactNode } from "react";
import { Check, AlertTriangle, Info, X, CircleAlert } from "lucide-react";
import { useTranslations } from "use-intl";

type ToastType = "success" | "danger" | "info" | "warning";

interface Toast {
  id: number;
  group?: string;
  message: string;
  type: ToastType;
}

interface ToastContextValue {
  addToast: (message: string, type: ToastType, timeout?: number, group?: string) => void;
}

const ToastContext = createContext<ToastContextValue>({ addToast: () => {} });

export function useToastContext() {
  return useContext(ToastContext);
}

let globalNextId = 0;

const typeBorderColors: Record<ToastType, string> = {
  success: "border-l-success",
  danger: "border-l-danger",
  info: "border-l-signal-accent",
  warning: "border-l-warning",
};

function ToastIcon({ type }: { type: ToastType }) {
  if (type === "success") return <Check size={14} className="shrink-0 text-success" aria-hidden="true" />;
  if (type === "danger") return <CircleAlert size={14} className="shrink-0 text-danger" aria-hidden="true" />;
  if (type === "warning") return <AlertTriangle size={14} className="shrink-0 text-warning" aria-hidden="true" />;
  return <Info size={14} className="shrink-0 text-signal-accent" aria-hidden="true" />;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const tc = useTranslations("common");
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = (message: string, type: ToastType, timeout = 3000, group?: string) => {
    const id = globalNextId++;
    setToasts((prev) => [
      ...(group ? prev.filter((item) => item.group !== group) : prev),
      { id, message, type, group },
    ]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, timeout);
  };

  const removeToast = (id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      <div
        className="fixed bottom-4 right-4 z-[9999] flex flex-col gap-2"
        aria-live="polite"
        aria-atomic="false"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`flex min-w-[16rem] max-w-[24rem] items-center gap-2.5 rounded-[3px] border border-border-control border-l-[3px] bg-bg-plate px-3.5 py-2.5 bevel-cap ${typeBorderColors[toast.type]}`}
          >
            <ToastIcon type={toast.type} />
            <span className="flex-1 text-[0.875rem] text-fg-primary">{toast.message}</span>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              className="rounded-[2px] p-0.5 text-fg-muted transition-colors duration-100 hover:bg-bg-rail hover:text-fg-primary cursor-pointer"
              aria-label={tc("close")}
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
