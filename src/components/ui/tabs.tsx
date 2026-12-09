import { ReactNode, useId, useState, type KeyboardEvent } from "react";

interface TabItem {
  label: ReactNode;
  content: ReactNode;
}

interface NeonTabsProps {
  tabs: TabItem[];
  className?: string;
  selectedIndex?: number;
  onChange?: (index: number) => void;
}

export function NeonTabs({
  tabs,
  className = "",
  selectedIndex,
  onChange,
}: NeonTabsProps) {
  const [internalIndex, setInternalIndex] = useState(0);
  const baseId = useId();
  const activeIndex = selectedIndex ?? internalIndex;

  function select(next: number) {
    if (selectedIndex === undefined) setInternalIndex(next);
    onChange?.(next);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      const next = (index + 1) % tabs.length;
      select(next);
      document.getElementById(`${baseId}-tab-${next}`)?.focus();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      const next = (index - 1 + tabs.length) % tabs.length;
      select(next);
      document.getElementById(`${baseId}-tab-${next}`)?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      select(0);
      document.getElementById(`${baseId}-tab-0`)?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      const last = tabs.length - 1;
      select(last);
      document.getElementById(`${baseId}-tab-${last}`)?.focus();
    }
  }

  return (
    <div>
      <div className="overflow-x-auto scrollbar-none">
        <div
          role="tablist"
          className={`inline-flex min-w-max items-stretch border border-border-grid bg-bg-rail rounded-[3px] p-0.5 ${className}`}
        >
          {tabs.map((tab, index) => {
            const selected = index === activeIndex;
            return (
              <button
                key={index}
                id={`${baseId}-tab-${index}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`${baseId}-panel-${index}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => select(index)}
                onKeyDown={(event) => handleKeyDown(event, index)}
                className={`min-h-[2rem] rounded-[2px] border-t-2 px-3.5 py-1 text-[0.8125rem] font-medium whitespace-nowrap transition-[background-color,color,border-color] duration-100 cursor-pointer ${
                  selected
                    ? "border-signal-accent bg-bg-plate text-fg-primary bevel-cap"
                    : "border-transparent text-fg-secondary hover:text-fg-primary"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>
      <div className="mt-3">
        {tabs.map((tab, index) => {
          const selected = index === activeIndex;
          return (
            <div
              key={index}
              id={`${baseId}-panel-${index}`}
              role="tabpanel"
              aria-labelledby={`${baseId}-tab-${index}`}
              hidden={!selected}
            >
              {tab.content}
            </div>
          );
        })}
      </div>
    </div>
  );
}
