"use client";

import { Icon } from "@/components/icons";
import { MAX_LINE_QTY } from "@/lib/cart";
import { cn } from "@/lib/utils";

type QtyStepperProps = {
  qty: number;
  onChange: (qty: number) => void;
  /** Stok varsa üst sınır `min(stok, 10)`. */
  stock?: number;
  /** Ürün adı: düğmelerin erişilebilir adı için. */
  name: string;
  /** Etiket/ikon rengi: `muted` koyu yüzeyde, `muted-light` açık yüzeyde. */
  tone?: "muted" | "muted-light";
};

/** `Adet − 1 +` (ref 07/08). Tıklama alanı 32 px; − 1'de, + sınırda pasif. */
export function QtyStepper({ qty, onChange, stock, name, tone = "muted" }: QtyStepperProps) {
  const max = Math.min(MAX_LINE_QTY, stock !== undefined && stock > 0 ? stock : MAX_LINE_QTY);
  const muted = tone === "muted" ? "text-fg-muted" : "text-drawer-fg/60";
  const button =
    "inline-flex size-7 items-center justify-center hover:brightness-108 disabled:cursor-not-allowed disabled:opacity-30";

  return (
    <div className="flex items-center text-13" role="group" aria-label={`${name} adedi`}>
      <span className={cn("mr-1", muted)}>Adet</span>
      <button
        type="button"
        className={button}
        aria-label="Adedi azalt"
        disabled={qty <= 1}
        onClick={() => onChange(qty - 1)}
      >
        <Icon name="minus" className="size-3.5" />
      </button>
      <span className="min-w-5 text-center font-semibold" aria-live="polite" aria-atomic="true">
        {qty}
      </span>
      <button
        type="button"
        className={button}
        aria-label="Adedi artır"
        disabled={qty >= max}
        onClick={() => onChange(qty + 1)}
      >
        <Icon name="plus" className="size-3.5" />
      </button>
    </div>
  );
}
