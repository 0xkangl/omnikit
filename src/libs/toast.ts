type ToastHandler = (
  message: string,
  type: "success" | "danger" | "info" | "warning",
  timeout?: number,
  id?: string
) => void;

let addToastFn: ToastHandler | null = null;

export function registerToastFn(fn: ToastHandler) {
  addToastFn = fn;
}

export function showToast(
  message: string,
  type: "success" | "danger" | "info" | "warning" = "success",
  timeout = 3000,
  id?: string
) {
  if (addToastFn) {
    addToastFn(message, type, timeout, id);
  }
}
