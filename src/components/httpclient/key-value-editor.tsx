import { useEffect, useId, useState, type KeyboardEvent } from "react";
import { Trash2 } from "lucide-react";
import { useTranslations } from "use-intl";
import type { KeyValue } from "../../libs/httpclient/types";

interface KeyValueEditorProps {
  pairs: KeyValue[];
  onChange: (pairs: KeyValue[]) => void;
  suggestions?: string[];
  keyPlaceholder?: string;
  valuePlaceholder?: string;
}

export function KeyValueEditor({
  pairs,
  onChange,
  suggestions,
  keyPlaceholder = "Key",
  valuePlaceholder = "Value",
}: KeyValueEditorProps) {
  const tc = useTranslations("common");
  const rows =
    pairs.length === 0 || pairs[pairs.length - 1].key !== "" || pairs[pairs.length - 1].value !== ""
      ? [...pairs, { key: "", value: "", enabled: true }]
      : pairs;

  function updateRow(index: number, field: keyof KeyValue, value: string | boolean) {
    const next = [...rows];
    next[index] = { ...next[index], [field]: value };
    onChange(next.filter((r, i) => i < next.length - 1 || r.key !== "" || r.value !== ""));
  }

  function removeRow(index: number) {
    const next = rows.filter((_, i) => i !== index);
    onChange(next.filter((r, i) => i < next.length - 1 || r.key !== "" || r.value !== ""));
  }

  return (
    <div className="space-y-2">
      {rows.map((row, index) => (
        <KVRow
          key={index}
          row={row}
          index={index}
          suggestions={suggestions}
          keyPlaceholder={keyPlaceholder}
          valuePlaceholder={valuePlaceholder}
          onUpdate={updateRow}
          onRemove={removeRow}
          isLast={index === rows.length - 1}
          tc={tc}
        />
      ))}
    </div>
  );
}

function KVRow({
  row,
  index,
  suggestions,
  keyPlaceholder,
  valuePlaceholder,
  onUpdate,
  onRemove,
  isLast,
  tc,
}: {
  row: KeyValue;
  index: number;
  suggestions?: string[];
  keyPlaceholder: string;
  valuePlaceholder: string;
  onUpdate: (index: number, field: keyof KeyValue, value: string | boolean) => void;
  onRemove: (index: number) => void;
  isLast: boolean;
  tc: ReturnType<typeof useTranslations>;
}) {
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const listId = useId();
  const hasSuggestions = Boolean(suggestions?.length);
  const filtered =
    suggestions?.filter((s) => s.toLowerCase().includes(row.key.toLowerCase())) ?? [];
  const expanded = showSuggestions && filtered.length > 0;
  const activeId =
    expanded && filtered[activeIndex] !== undefined ? listId + "-" + activeIndex : undefined;

  useEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView?.({ block: "nearest" });
  }, [activeId]);

  function closeSuggestions() {
    setShowSuggestions(false);
    setActiveIndex(-1);
  }

  function selectSuggestion(suggestion: string) {
    onUpdate(index, "key", suggestion);
    closeSuggestions();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!hasSuggestions || event.nativeEvent.isComposing) return;
    if (event.key === "Escape" && expanded) {
      event.preventDefault();
      event.stopPropagation();
      closeSuggestions();
    } else if (event.key === "Enter" && activeId) {
      event.preventDefault();
      selectSuggestion(filtered[activeIndex]);
    } else if ((event.key === "ArrowDown" || event.key === "ArrowUp") && filtered.length > 0) {
      event.preventDefault();
      setShowSuggestions(true);
      const last = filtered.length - 1;
      if (event.key === "ArrowDown") setActiveIndex(activeIndex < last ? activeIndex + 1 : 0);
      else setActiveIndex(activeIndex > 0 ? activeIndex - 1 : last);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <input
        type="checkbox"
        aria-label={row.key || keyPlaceholder + " " + (index + 1)}
        checked={row.enabled}
        onChange={(e) => onUpdate(index, "enabled", e.target.checked)}
        className="w-4 h-4 rounded accent-[#06D6A0] bg-bg-input border-border-default cursor-pointer shrink-0"
      />
      <div className="relative flex-1 min-w-0">
        <input
          type="text"
          value={row.key}
          role={hasSuggestions ? "combobox" : undefined}
          aria-label={keyPlaceholder}
          aria-controls={hasSuggestions ? listId : undefined}
          aria-expanded={hasSuggestions ? expanded : undefined}
          aria-autocomplete={hasSuggestions ? "list" : undefined}
          aria-activedescendant={activeId}
          onKeyDown={handleKeyDown}
          onBlur={closeSuggestions}
          onChange={(e) => {
            onUpdate(index, "key", e.target.value);
            setActiveIndex(-1);
            setShowSuggestions(hasSuggestions && e.target.value.length > 0);
          }}
          placeholder={keyPlaceholder}
          className="w-full bg-bg-input border border-border-default rounded-lg px-3 py-1.5 text-sm text-fg-primary placeholder:text-fg-muted focus:outline-none focus:border-accent-cyan transition-colors"
          onFocus={() => setShowSuggestions(hasSuggestions && row.key.length > 0)}
        />
        {hasSuggestions && (
          <div
            className="absolute top-full left-0 mt-1 min-w-[200px] max-h-40 overflow-y-auto bg-bg-elevated border border-border-default rounded-lg shadow-lg z-50"
            id={listId}
            hidden={!expanded}
            aria-label={keyPlaceholder}
            role="listbox"
          >
            {expanded &&
              filtered.map((s, optionIndex) => (
                <button
                  key={s}
                  type="button"
                  role="option"
                  id={listId + "-" + optionIndex}
                  tabIndex={-1}
                  aria-selected={optionIndex === activeIndex}
                  onMouseDown={(e) => e.preventDefault()}
                  className="w-full text-left px-3 py-1.5 text-sm text-fg-primary hover:bg-accent-cyan-dim aria-selected:bg-accent-cyan-dim transition-colors"
                  onClick={() => selectSuggestion(s)}
                >
                  {s}
                </button>
              ))}
          </div>
        )}
      </div>
      <input
        type="text"
        aria-label={valuePlaceholder}
        value={row.value}
        onChange={(e) => onUpdate(index, "value", e.target.value)}
        placeholder={valuePlaceholder}
        className="flex-1 min-w-0 bg-bg-input border border-border-default rounded-lg px-3 py-1.5 text-sm text-fg-primary placeholder:text-fg-muted focus:outline-none focus:border-accent-cyan transition-colors"
      />
      {!isLast && (
        <button
          type="button"
          onClick={() => onRemove(index)}
          aria-label={tc("removeItem")}
          className="text-fg-muted hover:text-danger transition-colors shrink-0 cursor-pointer"
        >
          <Trash2 size={16} />
        </button>
      )}
    </div>
  );
}
