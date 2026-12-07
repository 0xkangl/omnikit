import { type ComponentProps, useEffect, useRef, useState } from "react";
import { Clipboard, ClipboardCheck } from "lucide-react";
import { useTranslations } from "use-intl";
import { showToast } from "../../libs/toast";
import { Button } from "./button";

interface CopyButtonProps extends Pick<ComponentProps<typeof Button>, "variant" | "size"> {
  getContent: () => string;
  className?: string;
  toast?: boolean;
  timeout?: number;
  /** When true, always render the button — disabled state when content is empty */
  alwaysShow?: boolean;
  /** When provided, renders as a labeled Button component matching toolbar style */
  label?: string;
}

export function CopyButton({
  getContent,
  className = "",
  toast = true,
  timeout = 3000,
  alwaysShow = false,
  label,
  variant = "secondary",
  size = "sm",
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const latestAttempt = useRef(0);
  useEffect(
    () => () => {
      latestAttempt.current++;
      clearTimeout(resetTimer.current);
    },
    [],
  );
  const tc = useTranslations("common");
  const content = getContent();

  if (!alwaysShow && !content) return null;

  const disabled = alwaysShow && !content;

  async function handleCopy() {
    if (disabled) return;
    const attempt = ++latestAttempt.current;
    clearTimeout(resetTimer.current);
    try {
      await navigator.clipboard.writeText(content);
      if (attempt !== latestAttempt.current) return;
      setCopied(true);
      resetTimer.current = setTimeout(() => setCopied(false), timeout);
      if (toast) showToast(tc("copied"), "success", timeout);
    } catch {
      if (attempt !== latestAttempt.current) return;
      setCopied(false);
      showToast(tc("copyFailed"), "danger", timeout);
    }
  }

  const icon = copied ? (
    <ClipboardCheck size={label ? 14 : 18} className="text-accent-cyan" />
  ) : (
    <Clipboard size={label ? 14 : 18} />
  );

  if (label) {
    return (
      <Button
        variant={variant}
        size={size}
        onClick={handleCopy}
        disabled={disabled}
        className={className}
      >
        {icon}
        {copied ? tc("copied") : label}
      </Button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      disabled={disabled}
      className={`text-fg-muted hover:text-accent-cyan transition-colors duration-200 ${disabled ? "opacity-30 cursor-not-allowed" : ""} ${className}`}
      title="Copy"
      aria-label={tc("copy")}
    >
      {icon}
    </button>
  );
}
