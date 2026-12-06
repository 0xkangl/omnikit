import { useRouter, usePathname } from "@/i18n/navigation";
import { useTranslations } from "use-intl";
import { FlaskConical } from "lucide-react";
import { resolveStepId } from "../../libs/recipe/tool-step-map";
import { STORAGE_KEYS } from "../../libs/storage-keys";
import { showToast } from "../../libs/toast";
import type { RecipeDraft } from "../../libs/recipe/types";

interface SendToRecipeProps {
  getInput: () => string;
  toolState: Record<string, unknown>;
  params?: RecipeDraft["params"];
  className?: string;
  hiddenTitle?: boolean;
  hiddenIcon?: boolean;
  hiddenBorder?: boolean;
}

export default function SendToRecipe({
  getInput,
  toolState,
  params = {},
  className,
  hiddenTitle,
  hiddenIcon,
  hiddenBorder,
}: SendToRecipeProps) {
  const t = useTranslations("recipe");
  const tc = useTranslations("common");
  const router = useRouter();
  const pathname = usePathname();
  const stepId = resolveStepId(pathname, toolState);

  if (!stepId) return null;

  function handleSend() {
    if (!stepId) return;

    const draft: RecipeDraft = {
      input: getInput(),
      stepId,
      params,
      sourceTool: pathname,
    };

    try {
      sessionStorage.setItem(STORAGE_KEYS.recipeDraft, JSON.stringify(draft));
    } catch {
      showToast(tc("genericError"), "danger", 3000);
      return;
    }

    if (pathname === "/recipe") {
      window.dispatchEvent(new CustomEvent("recipe:draft"));
    } else {
      router.push("/recipe");
    }
  }

  const baseClassName = [
    "inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-lg transition-colors cursor-pointer",
    hiddenBorder
      ? "text-fg-secondary hover:text-accent-cyan"
      : "border border-accent-cyan text-accent-cyan hover:bg-accent-cyan/10 active:scale-95",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      type="button"
      onClick={handleSend}
      className={baseClassName}
      title={t("sendToRecipe")}
      aria-label={hiddenTitle ? t("sendToRecipe") : undefined}
    >
      {!hiddenIcon && <FlaskConical size={14} />}
      {!hiddenTitle && t("sendToRecipe")}
    </button>
  );
}
