"use client";

import { useId, useState, type ReactNode } from "react";
import { Icon } from "@/components/icons";
import { cn } from "@/lib/utils";

export type AccordionItem = {
  id: string;
  title: string;
  content: ReactNode;
};

type AccordionProps = {
  items: readonly AccordionItem[];
  /** Başlangıçta açık öğeler. */
  defaultOpen?: readonly string[];
  /** `single`: biri açılınca diğerleri kapanır. */
  type?: "single" | "multiple";
  className?: string;
};

/**
 * Erişilebilir accordion: başlık = `button[aria-expanded][aria-controls]`, panel = `region`.
 * Başlıkta —/+ ; kapalı panel `inert` (odaklanamaz, okunmaz). Enter/Space yerel.
 */
export function Accordion({
  items,
  defaultOpen = [],
  type = "multiple",
  className,
}: AccordionProps) {
  const [open, setOpen] = useState<readonly string[]>(defaultOpen);
  const base = useId();

  function toggle(id: string) {
    setOpen((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      return type === "single" ? [id] : [...prev, id];
    });
  }

  return (
    <div className={cn("border-t border-surface-line", className)}>
      {items.map((item) => {
        const isOpen = open.includes(item.id);
        const buttonId = `${base}-${item.id}-btn`;
        const panelId = `${base}-${item.id}-panel`;
        return (
          <div key={item.id} className="border-b border-surface-line">
            <h3>
              <button
                type="button"
                id={buttonId}
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggle(item.id)}
                className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left text-15 font-medium"
              >
                {item.title}
                <Icon name={isOpen ? "minus" : "plus"} className="size-4" />
              </button>
            </h3>
            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              inert={!isOpen}
              className={cn(
                "grid transition-[grid-template-rows] duration-250 ease-out",
                isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
              )}
            >
              <div className="overflow-hidden">
                <div className="px-4 pb-4 text-sm">{item.content}</div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
