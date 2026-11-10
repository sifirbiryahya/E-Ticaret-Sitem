import type { VerifyFailureReason } from "@/lib/payments/iyzico-result";

/**
 * Ödeme sonucu çekirdeği (saf, testli): stok ihtiyacı birleştirme, sonuç tipleri ve kullanıcı mesajları.
 * DB/iyzico çağrıları `server/orders.ts` içindedir; burası yalnız karar mantığıdır.
 */

/** PENDING_REFUND: iade talep edildi ama sonucu yazılmadı (süreç ortasında kesilmiş olabilir) -> yeniden denenir. */
export type RefundStatus = "NONE" | "PENDING_REFUND" | "REFUNDED" | "REFUND_FAILED";

/** Kullanıcıya gösterilen başarısızlık sınıfı (UI `?neden=` ile eşler). */
export type PaymentFailureKind = "PAYMENT" | "VERIFY" | "STOCK" | "COUPON";

export type PaymentOutcome =
  | { kind: "paid"; orderNumber: string; alreadyPaid: boolean }
  | {
      kind: "failed";
      orderNumber: string;
      failure: PaymentFailureKind;
      refundStatus: RefundStatus;
      /** Kullanıcıya gösterilecek Türkçe mesaj. */
      message: string;
    }
  /** iyzico sonucu şimdilik alınamadı / ödeme henüz tamamlanmadı: webhook ya da yeniden sorgu bekler. */
  | { kind: "pending"; orderNumber: string }
  | { kind: "unknown" };

export type StockNeed = { variantId: string; qty: number };

/**
 * Aynı varyant birden çok satırda olabilir (normal + çapraz satış): adetler toplanır ve düşüm
 * her zaman aynı sırada (variantId) yapılır → eşzamanlı işlemlerde kilitlenme (deadlock) riski azalır.
 */
export function aggregateStockNeeds(items: readonly StockNeed[]): StockNeed[] {
  const totals = new Map<string, number>();
  for (const item of items) {
    if (!Number.isInteger(item.qty) || item.qty < 1) throw new RangeError("qty must be a positive integer");
    totals.set(item.variantId, (totals.get(item.variantId) ?? 0) + item.qty);
  }
  return [...totals]
    .map(([variantId, qty]) => ({ variantId, qty }))
    .sort((a, b) => (a.variantId < b.variantId ? -1 : a.variantId > b.variantId ? 1 : 0));
}

const SUPPORT_HINT = "Sorun devam ederse müşteri hizmetleriyle iletişime geçin.";

export function failureMessage(input: {
  failure: PaymentFailureKind;
  refundStatus: RefundStatus;
  /** iyzico'nun kart/banka hata mesajı (Türkçe gelir); varsa gösterilir. */
  gatewayMessage?: string | null;
}): string {
  const { failure, refundStatus, gatewayMessage } = input;
  if (failure === "PAYMENT") {
    return gatewayMessage
      ? `Ödemeniz tamamlanamadı: ${gatewayMessage}`
      : "Ödemeniz tamamlanamadı. Kartınızdan çekim yapılmadı.";
  }
  const refund =
    refundStatus === "REFUNDED"
      ? "Çekilen tutar kartınıza iade edildi."
      : refundStatus === "PENDING_REFUND"
        ? "Çekilen tutarın iadesi başlatıldı; kısa süre içinde tamamlanacak."
      : refundStatus === "REFUND_FAILED"
        ? "İade işlemi otomatik tamamlanamadı; ekibimiz en kısa sürede sizinle iletişime geçecek."
        : "";
  const head =
    failure === "STOCK"
      ? "Siparişinizdeki bir ürün, ödeme sırasında tükendi."
      : failure === "COUPON"
        ? "Kupon kullanım limiti doldu, bu nedenle siparişiniz tamamlanamadı."
        : "Ödemeniz doğrulanamadığı için siparişiniz tamamlanamadı.";
  return [head, refund, SUPPORT_HINT].filter(Boolean).join(" ");
}

/** Doğrulama hata nedeninden kullanıcı sınıfı: ödeme hatası mı, doğrulama hatası mı. */
export function failureKindFor(reason: VerifyFailureReason): PaymentFailureKind {
  return reason === "PAYMENT_FAILED" ? "PAYMENT" : "VERIFY";
}

/** Ödeme alındıktan sonra kupon limiti dolmuş çıktı (O4). */
export const COUPON_LIMIT_ERROR_CODE = "COUPON_LIMIT";

export type StoredPayment = {
  status: string;
  errorCode: string | null;
  errorMessage: string | null;
  refundStatus: string | null;
};

function toRefundStatus(value: string | null): RefundStatus {
  return value === "REFUNDED" || value === "REFUND_FAILED" || value === "PENDING_REFUND" ? value : "NONE";
}

/**
 * Kayıtlı (son durumdaki) ödemeden sonuç üretir: aynı token'ın ikinci kez gelmesi (callback + webhook,
 * sayfa yenileme) iyzico'ya yeniden gitmeden AYNI sonucu verir. `INIT` → `null` (henüz karar yok).
 */
export function outcomeFromStoredPayment(orderNumber: string, payment: StoredPayment): PaymentOutcome | null {
  if (payment.status === "SUCCESS") return { kind: "paid", orderNumber, alreadyPaid: true };
  if (payment.status === "STOCK_FAILED") {
    const refundStatus = toRefundStatus(payment.refundStatus);
    return {
      kind: "failed",
      orderNumber,
      failure: "STOCK",
      refundStatus,
      message: failureMessage({ failure: "STOCK", refundStatus }),
    };
  }
  if (payment.status === "FAILURE") {
    const refundStatus = toRefundStatus(payment.refundStatus);
    // Ödeme hatası (kart reddi vb.) `errorCode` ile iyzico'dan gelir; doğrulama reddi `VERIFY_*` ile işaretlenir.
    const coupon = payment.errorCode === COUPON_LIMIT_ERROR_CODE;
    const verify = payment.errorCode?.startsWith("VERIFY_") ?? false;
    const failure: PaymentFailureKind = coupon ? "COUPON" : verify ? "VERIFY" : "PAYMENT";
    return {
      kind: "failed",
      orderNumber,
      failure,
      refundStatus,
      message: failureMessage({ failure, refundStatus, gatewayMessage: verify || coupon ? null : payment.errorMessage }),
    };
  }
  return null;
}

/** Teşekkür sayfasında sepeti boşaltma penceresi: yalnız az önce ödenen siparişte. */
export const JUST_PAID_WINDOW_MS = 15 * 60 * 1000;

/** Sipariş `PAID` ve ödeme zamanı son 15 dakika içinde mi? (Eski siparişe dönüş yeni sepeti silmesin.) */
export function isJustPaid(status: string, paidAt: Date | null, now: number = Date.now()): boolean {
  if (status !== "PAID" || !paidAt) return false;
  const age = now - paidAt.getTime();
  return age >= 0 && age < JUST_PAID_WINDOW_MS;
}

/** PENDING_REFUND bu süreden eskiyse işlem yarıda kalmış sayılır ve yeniden denenebilir. */
export const PENDING_REFUND_STALE_MS = 2 * 60 * 1000;

/**
 * Nihai (FAILURE / STOCK_FAILED) ama para iadesi tamamlanmamış ödeme mi? Callback/webhook tekrarında iade yeniden denenir.
 * REFUND_FAILED hemen; PENDING_REFUND yalnız bayatsa (eşzamanlı çift iade olmasın).
 */
export function shouldRetryRefund(
  payment: { status: string; refundStatus: string | null; paymentId: string | null; updatedAt: Date },
  now: Date,
): boolean {
  if (payment.status !== "FAILURE" && payment.status !== "STOCK_FAILED") return false;
  if (!payment.paymentId) return false;
  if (payment.refundStatus === "REFUND_FAILED") return true;
  return (
    payment.refundStatus === "PENDING_REFUND" && now.getTime() - payment.updatedAt.getTime() >= PENDING_REFUND_STALE_MS
  );
}
