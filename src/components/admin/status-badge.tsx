import type { ReactNode } from "react";
import type { OrderStatus, ProductStatus, ReviewStatus } from "@/generated/prisma/client";
import { cn } from "@/lib/utils";

type Tone = "neutral" | "warn" | "info" | "strong" | "danger" | "muted";

const TONE: Record<Tone, string> = {
  neutral: "border-surface-line text-fg-muted",
  muted: "border-surface-line text-review-text",
  warn: "border-star text-star",
  info: "border-transparent bg-pill text-fg",
  strong: "border-transparent bg-fg text-header",
  // Kırmızı METİN koyu kart zemininde (#151717) 4.5:1'in altında kalır → kırmızı yalnız çerçeve, metin beyaz.
  danger: "border-danger text-fg",
};

/** Durum rozeti: renk TEK başına anlam taşımaz, her zaman metin içerir. */
export function StatusBadge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center border px-2 py-0.5 text-13 leading-5 font-semibold whitespace-nowrap",
        TONE[tone],
      )}
    >
      {children}
    </span>
  );
}

export const ORDER_STATUS_TONE: Record<OrderStatus, Tone> = {
  PENDING_PAYMENT: "neutral",
  PAID: "warn",
  PREPARING: "warn",
  SHIPPED: "info",
  DELIVERED: "strong",
  CANCELLED: "danger",
  REFUNDED: "danger",
};

export const PRODUCT_STATUS: Record<ProductStatus, { label: string; tone: Tone }> = {
  DRAFT: { label: "Taslak", tone: "neutral" },
  ACTIVE: { label: "Yayında", tone: "strong" },
  ARCHIVED: { label: "Arşiv", tone: "muted" },
};

export const REVIEW_STATUS: Record<ReviewStatus, { label: string; tone: Tone }> = {
  PENDING: { label: "Onay bekliyor", tone: "warn" },
  APPROVED: { label: "Onaylı", tone: "strong" },
  REJECTED: { label: "Reddedildi", tone: "danger" },
};
