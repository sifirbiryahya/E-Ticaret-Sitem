"use client";

import { useId, useState, type ReactNode } from "react";
import { Icon } from "@/components/icons";
import { cn } from "@/lib/utils";

type SummaryToggleProps = {
  /** Kapalıyken çubukta görünen toplam metni. */
  total: string;
  defaultOpen?: boolean;
  children: ReactNode;
};

/**
 * Mobil (< 1024, REF-YOK türetildi): sipariş özeti kapalı bir çubuk; dokununca açılır.
 * ≥ 1024'te çubuk gizlenir, özet sağ sütunda hep açıktır (tek DOM).
 */
export function SummaryToggle({ total, defaultOpen = false, children }: SummaryToggleProps) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();
  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        className="flex min-h-hit w-full items-center justify-between px-5 py-3 text-15 font-medium lg:hidden"
      >
        <span className="inline-flex items-center gap-2">
          {open ? "Sipariş özetini gizle" : "Sipariş özetini göster"}
          <Icon name="chevron-down" className={cn("size-4 transition-transform", open && "rotate-180")} />
        </span>
        <span className="font-bold">{total}</span>
      </button>
      <div id={panelId} className={cn(open ? "block" : "hidden", "lg:block")}>
        {children}
      </div>
    </>
  );
}
