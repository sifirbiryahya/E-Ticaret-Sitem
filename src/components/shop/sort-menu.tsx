"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Icon } from "@/components/icons";
import {
  SORT_LABELS,
  SORT_OPTIONS,
  serializeListingParams,
  type ListingState,
  type SortOption,
} from "@/lib/listing";
import { cn } from "@/lib/utils";

/**
 * Sıralama menüsü (REF-YOK, REFERENCE-NOTES #13): "Sırala: Öne çıkan ▾" sade metin menü.
 * Seçim URL'yi günceller (`?sirala=`), sayfa 1'e döner. Esc / dışa tıklama kapatır, ↑↓ gezinir.
 */
export function SortMenu({ state }: { state: ListingState }) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  function choose(sort: SortOption) {
    setOpen(false);
    triggerRef.current?.focus();
    if (sort === state.sort) return;
    const query = serializeListingParams({ ...state, sort, page: 1 });
    startTransition(() => {
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    });
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape" && open) {
      event.stopPropagation();
      setOpen(false);
      triggerRef.current?.focus();
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    if (!open) {
      setOpen(true);
      return;
    }
    const items = [...(rootRef.current?.querySelectorAll<HTMLElement>("[role='menuitemradio']") ?? [])];
    const index = items.findIndex((item) => item === document.activeElement);
    const next = event.key === "ArrowDown" ? index + 1 : index - 1;
    items[(next + items.length) % items.length]?.focus();
  }

  return (
    <div ref={rootRef} onKeyDown={onKeyDown} className="relative inline-block text-sm font-medium">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((value) => !value)}
        className={cn("inline-flex items-center gap-1 py-2", pending && "opacity-60")}
      >
        <span className="text-fg-muted">Sırala:</span> {SORT_LABELS[state.sort]}
        <Icon name="chevron-down" className={cn("size-4 transition-transform", open && "rotate-180")} />
      </button>
      {open ? (
        <div
          id={menuId}
          role="menu"
          aria-label="Sıralama"
          className="absolute top-full right-0 z-(--z-mega) mt-1 min-w-44 border border-header-line bg-header py-2"
        >
          {SORT_OPTIONS.map((sort) => (
            <button
              key={sort}
              type="button"
              role="menuitemradio"
              aria-checked={sort === state.sort}
              onClick={() => choose(sort)}
              className={cn(
                "block w-full px-4 py-2 text-left whitespace-nowrap hover:bg-fg/10",
                sort === state.sort ? "font-bold" : "font-medium",
              )}
            >
              {SORT_LABELS[sort]}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
