import type { ComponentPropsWithRef } from "react";
import { cn } from "@/lib/utils";

type SizeChipProps = Omit<ComponentPropsWithRef<"button">, "role" | "children"> & {
  label: string;
  selected?: boolean;
  /** Tükenmiş: açık gri zemin, soluk metin, çapraz çizgi, tıklanamaz. */
  soldOut?: boolean;
};

/**
 * Beden çipi (DESIGN-SYSTEM §4): 50×50 (uzun etiket 60×50), köşe 0.
 * Durumlar: normal (1 px beyaz çerçeve) · seçili (çerçevesiz, kalın metin, siyah zemin) ·
 * tükendi (çapraz çizgili) · disabled. `ChipGroup` içinde `role="radio"` olarak kullanılır.
 */
export function SizeChip({
  label,
  selected = false,
  soldOut = false,
  disabled,
  className,
  type = "button",
  ...rest
}: SizeChipProps) {
  const unavailable = soldOut || disabled;
  return (
    <button
      type={type}
      role="radio"
      aria-checked={selected}
      disabled={unavailable}
      className={cn(
        "relative inline-flex h-chip items-center justify-center px-3 text-sm",
        label.length > 2 ? "min-w-chip-wide" : "min-w-chip",
        soldOut
          ? "cursor-not-allowed bg-chip-soldout font-normal text-co-muted"
          : selected
            ? "border border-transparent bg-header font-extrabold text-fg"
            : "border border-current font-bold hover:bg-current/10",
        disabled && !soldOut && "cursor-not-allowed opacity-40",
        className,
      )}
      {...rest}
    >
      {label}
      {soldOut ? (
        <>
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 size-full text-co-muted"
            aria-hidden="true"
          >
            <line
              x1="0"
              y1="100"
              x2="100"
              y2="0"
              stroke="currentColor"
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          <span className="sr-only"> (tükendi)</span>
        </>
      ) : null}
    </button>
  );
}
