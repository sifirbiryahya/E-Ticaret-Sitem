"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import {
  hasActiveFilters,
  serializeListingParams,
  toggleValue,
  type ListingState,
} from "@/lib/listing";
import { cn } from "@/lib/utils";
import type { FacetsDTO } from "@/server/dto";

type Tone = "dark" | "light";

type FilterPanelProps = {
  facets: FacetsDTO;
  state: ListingState;
  tone?: Tone;
  className?: string;
};

/** Filtre değişince URL güncellenir (paylaşılabilir); sunucu sayfayı + facet sayılarını yeniden hesaplar. */
function useFilterNavigation(state: ListingState) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();

  function apply(next: Partial<ListingState>) {
    const query = serializeListingParams({ ...state, ...next, page: 1 });
    startTransition(() => {
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    });
  }
  return { apply, pending };
}

type ChipProps = {
  label: string;
  count: number;
  pressed: boolean;
  tone: Tone;
  onClick: () => void;
};

/** Filtre çipi (DESIGN-SYSTEM §4): 40 px, 1 px çerçeve, etiket 13/600 + soluk `( adet )`. Seçili = dolu zemin (REF-YOK). */
function FilterChip({ label, count, pressed, tone, onClick }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "inline-flex h-filter-chip items-center gap-1 border px-3 text-13 whitespace-nowrap",
        tone === "dark"
          ? pressed
            ? "border-fg bg-fg text-header"
            : "border-fg text-fg hover:bg-fg/10"
          : pressed
            ? "border-drawer-fg bg-drawer-fg text-drawer-bg"
            : "border-drawer-fg text-drawer-fg hover:bg-drawer-fg/10",
      )}
    >
      <span className="font-semibold">{label}</span>
      <span className={cn("font-normal", pressed ? "opacity-70" : tone === "dark" ? "text-fg-muted" : "text-co-muted")}>
        ( {count} )
      </span>
    </button>
  );
}

type GroupProps = { title: string; children: React.ReactNode };

/** Açılır grup: başlıkta ⌃/⌄ (açıkken yukarı). */
function FilterGroup({ title, children }: GroupProps) {
  const [open, setOpen] = useState(true);
  return (
    <section className="mb-4.5">
      <h3 className="text-13 font-semibold">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
          className="flex w-full items-center justify-between py-2"
        >
          {title}
          <Icon name="chevron-down" className={cn("size-5 transition-transform", open && "rotate-180")} />
        </button>
      </h3>
      {open ? <div className="mt-2 flex flex-wrap gap-x-2 gap-y-2.5">{children}</div> : null}
    </section>
  );
}

/**
 * Filtre sütunu (PAGES-SPEC L2): Beden · Renk · "Filtreleri temizle". Facet yokken de sütun/temizle
 * bağlantısı yerinde kalır (REFERENCE-NOTES C2). Beden/renk çoklu seçim; URL `?beden=S,M&renk=siyah`.
 */
export function FilterPanel({ facets, state, tone = "dark", className }: FilterPanelProps) {
  const { apply, pending } = useFilterNavigation(state);
  const active = hasActiveFilters(state);

  return (
    <div className={cn("transition-opacity", pending && "opacity-60", className)} aria-busy={pending}>
      {/* Tek seçenekli grup anlamsız (ör. yalnız "Std"): seçili değilse gizlenir (C2 görünümü). */}
      {facets.sizes.length > 1 || state.sizes.length > 0 ? (
        <FilterGroup title="Beden">
          {facets.sizes.map((size) => (
            <FilterChip
              key={size.value}
              label={size.value}
              count={size.count}
              tone={tone}
              pressed={state.sizes.includes(size.value)}
              onClick={() => apply({ sizes: toggleValue(state.sizes, size.value) })}
            />
          ))}
        </FilterGroup>
      ) : null}
      {facets.colors.length > 1 || state.colors.length > 0 ? (
        <FilterGroup title="Renk">
          {facets.colors.map((color) => (
            <FilterChip
              key={color.slug}
              label={color.name}
              count={color.count}
              tone={tone}
              pressed={state.colors.includes(color.slug)}
              onClick={() => apply({ colors: toggleValue(state.colors, color.slug) })}
            />
          ))}
        </FilterGroup>
      ) : null}
      <button
        type="button"
        disabled={!active}
        onClick={() => apply({ sizes: [], colors: [] })}
        className={cn(
          "text-15 font-medium",
          tone === "dark" ? "text-fg-muted" : "text-co-muted",
          active ? "hover:underline" : "cursor-default",
        )}
      >
        Filtreleri temizle
      </button>
    </div>
  );
}

/** <1024: "Filtrele" butonu → alt sayfa (REF-YOK, wf-11). Seçili filtre adedi düğmede görünür. */
export function MobileFilters({
  facets,
  state,
  total,
}: {
  facets: FacetsDTO;
  state: ListingState;
  /** Güncel sonuç adedi — sabit "Sonuçları göster (N)" düğmesinde. */
  total: number;
}) {
  const [open, setOpen] = useState(false);
  const activeCount = state.sizes.length + state.colors.length;

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className="inline-flex h-filter-chip items-center border border-fg px-4 text-13 font-semibold hover:bg-fg/10"
      >
        Filtrele{activeCount > 0 ? ` (${activeCount})` : ""}
      </button>
      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title="Filtrele"
        side="bottom"
        footer={
          <div className="p-4">
            <Button variant="drawer" onClick={() => setOpen(false)}>
              Sonuçları göster ({total})
            </Button>
          </div>
        }
      >
        <FilterPanel facets={facets} state={state} tone="light" className="py-4" />
      </Drawer>
    </>
  );
}
