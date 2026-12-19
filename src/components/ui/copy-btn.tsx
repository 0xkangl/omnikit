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
  alwaysShow?: boolean;
  label?: string;
  ariaLabel?: string;
}

export function CopyButton({
  getContent,
  className = "",
  toast = true,
  timeout = 3000,
  alwaysShow = false,
  label,
  ariaLabel,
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
    <ClipboardCheck size={label ? 14 : 16} className="text-success" aria-hidden="true" />
  ) : (
    <Clipboard size={label ? 14 : 16} aria-hidden="true" />
  );

  if (label) {
    return (
      <Button
        aria-label={copied ? undefined : ariaLabel}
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
      className={`inline-flex items-center justify-center rounded-[2px] p-1 text-fg-secondary transition-[color,background-color] duration-100 hover:bg-bg-rail hover:text-fg-primary cursor-pointer ${disabled ? "opacity-35 cursor-not-allowed" : ""} ${className}`}
      title={tc("copy")}
      aria-label={tc("copy")}
    >
      {icon}
    </button>
  );
}
