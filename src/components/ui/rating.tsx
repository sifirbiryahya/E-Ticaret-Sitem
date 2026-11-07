import { Icon } from "@/components/icons";
import { cn } from "@/lib/utils";

type RatingProps = {
  /** 0–5; kesirli değerler kısmi dolgu alır. */
  value: number;
  /** Değerlendirme sayısı; verilirse yanında metin gösterilir. */
  count?: number;
  /** `star` sarı (liste, ana sayfa, PDP üst satır) · `review` beyaz (PDP "Yorumlar"). */
  tone?: "star" | "review";
  /** Yıldız boyutu: sm 14 · md 16 · lg 18 px. */
  size?: "sm" | "md" | "lg";
  /** Sayıyı parantezli yaz: "(128 değerlendirme)". */
  parenthesized?: boolean;
  className?: string;
};

const starSize = { sm: "size-3.5", md: "size-4", lg: "size-4.5" } as const;

export function Rating({
  value,
  count,
  tone = "star",
  size = "sm",
  parenthesized = true,
  className,
}: RatingProps) {
  const clamped = Math.min(5, Math.max(0, value));
  const fillPercent = (clamped / 5) * 100;
  const label = `5 üzerinden ${clamped} puan${count !== undefined ? `, ${count} değerlendirme` : ""}`;
  const countText = count !== undefined ? `${count} değerlendirme` : null;

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <span role="img" aria-label={label} className="relative inline-flex">
        <span className="flex text-dot-off" aria-hidden="true">
          {Array.from({ length: 5 }, (_, i) => (
            <Icon key={i} name="star" className={cn(starSize[size], "fill-current stroke-0")} />
          ))}
        </span>
        <span
          className={cn(
            "absolute inset-y-0 left-0 flex overflow-hidden",
            tone === "star" ? "text-star" : "text-star-review",
          )}
          style={{ width: `${fillPercent}%` }}
          aria-hidden="true"
        >
          {Array.from({ length: 5 }, (_, i) => (
            <Icon
              key={i}
              name="star"
              className={cn(starSize[size], "shrink-0 fill-current stroke-0")}
            />
          ))}
        </span>
      </span>
      {countText ? (
        <span className="text-xs whitespace-nowrap text-fg-muted">
          {parenthesized ? `(${countText})` : countText}
        </span>
      ) : null}
    </div>
  );
}
