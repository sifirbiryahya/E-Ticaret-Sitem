import { discountPercent, formatTRY } from "@/lib/money";
import { cn } from "@/lib/utils";
import { Badge } from "./badge";

type PriceProps = {
  /** Güncel satış fiyatı, kuruş. */
  minor: number;
  /** İndirim öncesi fiyat, kuruş. Yoksa/yüksek değilse rozet ve eski fiyat çizilmez. */
  compareAtMinor?: number | null;
  /** `list` 17/700 · `card` ana sayfa 18/800 · `pdp` 20/700 siyah rozet. */
  size?: "list" | "card" | "pdp";
  className?: string;
};

const sizes = {
  list: { now: "text-17 font-bold", old: "text-15", badge: "discount" },
  card: { now: "text-lg font-extrabold", old: "text-15", badge: "discount" },
  pdp: { now: "text-xl font-bold", old: "text-15", badge: "discount-pdp" },
} as const;

/** `[rozet] ~~eski~~ yeni` — rozet solda, sağında iki satır (DESIGN-SYSTEM §4). */
export function Price({ minor, compareAtMinor, size = "list", className }: PriceProps) {
  const percent = compareAtMinor ? discountPercent(compareAtMinor, minor) : 0;
  const s = sizes[size];

  if (!percent || !compareAtMinor) {
    return <p className={cn("leading-tight", s.now, className)}>{formatTRY(minor)}</p>;
  }

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <Badge variant={s.badge}>{`%${percent}`}</Badge>
      <p className="flex flex-col leading-tight">
        <span className="sr-only">Eski fiyat</span>
        <del className={cn("text-fg-muted", s.old)}>{formatTRY(compareAtMinor)}</del>
        <span className="sr-only">Yeni fiyat</span>
        <ins className={cn("no-underline", s.now)}>{formatTRY(minor)}</ins>
      </p>
    </div>
  );
}
