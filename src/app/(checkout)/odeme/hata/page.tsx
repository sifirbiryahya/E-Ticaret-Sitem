import type { Metadata } from "next";
import { PaymentFailedView } from "@/components/checkout/result-card";
import { ORDER_NUMBER_PATTERN } from "@/lib/order-access";
import { failureMessage, type PaymentFailureKind, type RefundStatus } from "@/lib/order-payment";

export const metadata: Metadata = {
  title: "Ödeme tamamlanamadı",
  robots: { index: false, follow: false },
};

type PageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const first = (value: string | string[] | undefined): string | undefined => (Array.isArray(value) ? value[0] : value);

const REFUND: Record<string, RefundStatus> = {
  ok: "REFUNDED",
  hata: "REFUND_FAILED",
  bekliyor: "PENDING_REFUND",
  yok: "NONE",
};
const KIND: Record<string, PaymentFailureKind> = {
  odeme: "PAYMENT",
  dogrulama: "VERIFY",
  stok: "STOCK",
  kupon: "COUPON",
};

/**
 * Ödeme hatası (REF-YOK, türetildi). Callback `?no=…&neden=odeme|dogrulama|stok|kupon|gecersiz|hata&iade=ok|hata|bekliyor|yok`
 * ile yönlendirir. Sorgu değerleri yalnız beyaz listeyle eşlenir; mesaj sunucu fonksiyonundan (`failureMessage`) gelir,
 * serbest metin basılmaz. Sipariş no yalnız biçim doğrulanınca gösterilir (içerik sızdırmaz).
 */
export default async function PaymentFailedPage({ searchParams }: PageProps) {
  const query = await searchParams;
  const reason = first(query.neden) ?? "hata";
  const refundKey = first(query.iade) ?? "yok";
  const refund: RefundStatus = Object.hasOwn(REFUND, refundKey) ? REFUND[refundKey] : "NONE";
  const rawNo = first(query.no);
  const orderNumber = rawNo && ORDER_NUMBER_PATTERN.test(rawNo) ? rawNo : null;

  const kind = Object.hasOwn(KIND, reason) ? KIND[reason] : undefined;
  const message = kind
    ? failureMessage({ failure: kind, refundStatus: refund })
    : reason === "gecersiz"
      ? "Ödeme oturumu geçersiz ya da süresi dolmuş. Lütfen ödemeyi baştan başlatın."
      : "Ödemeniz işlenirken beklenmeyen bir hata oluştu. Kartınızdan çekim yapıldıysa en kısa sürede iade edilecektir.";

  return <PaymentFailedView message={message} orderNumber={orderNumber} />;
}
