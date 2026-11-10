import { z } from "zod";

/**
 * Sipariş durum makinesi (saf, testli). DB/iyzico çağrısı yok: yönetim paneli yalnız DURUM ve not tutar.
 * Gerçek iyzico iadesi bu fazda çağrılmaz (sandbox doğrulanmadı) → "REFUNDED" elle işarettir.
 *
 *   PAID → PREPARING → SHIPPED → DELIVERED
 *   PAID | PREPARING → CANCELLED   (stok iade edilir)
 *   CANCELLED | SHIPPED | DELIVERED → REFUNDED
 * PENDING_PAYMENT yönetici tarafından değiştirilmez (ödeme akışına aittir; temizlik Faz 12).
 */
export const ORDER_STATUSES = [
  "PENDING_PAYMENT",
  "PAID",
  "PREPARING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "REFUNDED",
] as const;
export type AdminOrderStatus = (typeof ORDER_STATUSES)[number];

const NEXT: Record<AdminOrderStatus, readonly AdminOrderStatus[]> = {
  PENDING_PAYMENT: [],
  PAID: ["PREPARING", "CANCELLED"],
  PREPARING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED", "REFUNDED"],
  DELIVERED: ["REFUNDED"],
  CANCELLED: ["REFUNDED"],
  REFUNDED: [],
};

export function allowedNextStatuses(from: AdminOrderStatus): readonly AdminOrderStatus[] {
  return NEXT[from];
}

export function canTransition(from: AdminOrderStatus, to: AdminOrderStatus): boolean {
  return NEXT[from].includes(to);
}

/** Ödemede düşen stok yalnız gönderilmemiş siparişin iptalinde geri yazılır. */
export function shouldRestock(from: AdminOrderStatus, to: AdminOrderStatus): boolean {
  return to === "CANCELLED" && (from === "PAID" || from === "PREPARING");
}

export const NOTE_MIN = 3;
export const NOTE_MAX = 500;

const carrier = z.string().trim().min(2, "Kargo firmasını girin.").max(60, "Kargo firması çok uzun.");
const tracking = z
  .string()
  .trim()
  .min(4, "Takip numarasını girin.")
  .max(60, "Takip numarası çok uzun.")
  .regex(/^[A-Za-z0-9-]+$/, "Takip numarası yalnız harf, rakam ve tire içerebilir.");
const note = z
  .string()
  .trim()
  .min(NOTE_MIN, "Gerekçe notu girin.")
  .max(NOTE_MAX, `Not en fazla ${NOTE_MAX} karakter olabilir.`);

/** `to`ya göre gereken alanlar: SHIPPED → kargo + takip no; CANCELLED/REFUNDED → not. */
export const transitionInputSchema = z.discriminatedUnion("to", [
  z.object({ to: z.literal("PREPARING") }),
  z.object({ to: z.literal("SHIPPED"), carrier, tracking }),
  z.object({ to: z.literal("DELIVERED") }),
  z.object({ to: z.literal("CANCELLED"), note }),
  z.object({ to: z.literal("REFUNDED"), note }),
]);
export type TransitionInput = z.infer<typeof transitionInputSchema>;

const NOTE_LOG_MAX = 2000;

/** Yönetici notunu tarih damgasıyla mevcut nota ekler; toplam uzunluk sınırlıdır (en yeni kalır). */
export function appendAdminNote(existing: string | null, note: string, at: Date): string {
  const stamp = at.toISOString().slice(0, 16).replace("T", " ");
  const line = `[${stamp}] ${note.trim()}`;
  const joined = existing ? `${existing}\n${line}` : line;
  return joined.length > NOTE_LOG_MAX ? joined.slice(joined.length - NOTE_LOG_MAX) : joined;
}
