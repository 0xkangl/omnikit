import { ChevronDown } from "lucide-react";
import { ReactNode } from "react";

interface AccordionItem {
  title: ReactNode;
  content: ReactNode;
  defaultOpen?: boolean;
}

interface AccordionProps {
  items: AccordionItem[];
  className?: string;
}

export function Accordion({ items, className = "" }: AccordionProps) {
  return (
    <div
      className={`divide-y divide-border-grid border border-border-grid rounded-[4px] bg-bg-plate overflow-hidden ${className}`}
    >
      {items.map((item, index) => (
        <details key={index} open={item.defaultOpen} className="group">
          <summary className="flex w-full list-none items-center justify-between gap-3 px-4 py-3 text-left text-[0.9375rem] font-medium text-fg-primary transition-[background-color] duration-100 hover:bg-bg-rail cursor-pointer [&::-webkit-details-marker]:hidden">
            <span>{item.title}</span>
            <ChevronDown
              size={16}
              aria-hidden="true"
              className="shrink-0 text-fg-muted transition-transform duration-150 group-open:rotate-180"
            />
          </summary>
          <div className="border-t border-border-grid bg-bg-readout px-4 py-3 text-[0.9375rem] leading-relaxed text-fg-secondary">
            {item.content}
          </div>
        </details>
      ))}
    </div>
  );
}
