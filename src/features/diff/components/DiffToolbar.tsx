import { useTranslations } from "use-intl";
import { ArrowLeftRight, ArrowUpDown, Columns2, X } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { CopyButton } from "../../../components/ui/copy-btn";
import { StyledCheckbox } from "../../../components/ui/input";
import { ControlDeck, SwitchTrack } from "../../../components/workbench";
import type { ViewMode } from "./DiffViewer";

export type LayoutMode = "horizontal" | "vertical";

export interface DiffOptions {
  ignoreWhitespace: boolean;
  ignoreCase: boolean;
}

export interface DiffToolbarProps {
  viewMode: ViewMode;
  onViewModeChange: (v: ViewMode) => void;
  layoutMode: LayoutMode;
  onLayoutModeChange: (v: LayoutMode) => void;
  options: DiffOptions;
  onOptionsChange: (next: DiffOptions) => void;
  onSwap: () => void;
  onClearAll: () => void;
  patch: string;
  hideViewToggle: boolean;
  hideLayoutToggle: boolean;
  canSwap: boolean;
  canClearAll: boolean;
}

export function DiffToolbar({
  viewMode,
  onViewModeChange,
  layoutMode,
  onLayoutModeChange,
  options,
  onOptionsChange,
  onSwap,
  onClearAll,
  patch,
  hideViewToggle,
  hideLayoutToggle,
  canSwap,
  canClearAll,
}: DiffToolbarProps) {
  const t = useTranslations("diff");
  const tc = useTranslations("common");

  return (
    <ControlDeck>
      <div className="flex flex-wrap items-center gap-2.5">
        {!hideLayoutToggle && (
          <SwitchTrack
            ariaLabel={t("layout.label")}
            value={layoutMode}
            onChange={onLayoutModeChange}
            options={[
              {
                value: "horizontal",
                label: (
                  <span className="inline-flex items-center gap-1">
                    <Columns2 size={13} aria-hidden="true" />
                    {t("layout.horizontal")}
                  </span>
                ),
              },
              {
                value: "vertical",
                label: (
                  <span className="inline-flex items-center gap-1">
                    <ArrowUpDown size={13} aria-hidden="true" />
                    {t("layout.vertical")}
                  </span>
                ),
              },
            ]}
          />
        )}

        {!hideViewToggle && (
          <SwitchTrack
            ariaLabel={t("view.label")}
            value={viewMode}
            onChange={onViewModeChange}
            options={[
              { value: "side", label: t("view.sideBySide") },
              { value: "inline", label: t("view.inline") },
            ]}
          />
        )}

        <div
          className="flex flex-wrap items-center gap-3"
          role="group"
          aria-label={t("options.label")}
        >
          <StyledCheckbox
            label={t("options.ignoreWhitespace")}
            checked={options.ignoreWhitespace}
            onChange={(e) =>
              onOptionsChange({
                ...options,
                ignoreWhitespace: e.target.checked,
              })
            }
          />
          <StyledCheckbox
            label={t("options.ignoreCase")}
            checked={options.ignoreCase}
            onChange={(e) =>
              onOptionsChange({
                ...options,
                ignoreCase: e.target.checked,
              })
            }
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={!canSwap}
          onClick={onSwap}
        >
          <ArrowLeftRight size={14} aria-hidden="true" />
          {t("swap")}
        </Button>

        <CopyButton
          label={t("copyDiff")}
          getContent={() => patch}
          alwaysShow
          variant="secondary"
          size="sm"
          timeout={2000}
        />

        <Button
          variant="danger"
          size="sm"
          disabled={!canClearAll}
          onClick={onClearAll}
        >
          <X size={14} aria-hidden="true" />
          {tc("clearAll")}
        </Button>
      </div>
    </ControlDeck>
  );
}
