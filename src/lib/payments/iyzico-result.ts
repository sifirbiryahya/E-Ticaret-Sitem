import { tl } from "@/lib/money";

/**
 * iyzico `checkoutForm.retrieve` yanıtının doğrulaması (saf, testli). Callback/webhook yalnız
 * token taşır; ödemenin gerçek olup olmadığı BU yanıtla, siparişin kendi kayıtlarına karşı kontrol edilir.
 */

export type IyzicoItemTransaction = {
  itemId?: string;
  paymentTransactionId?: string | number;
  price?: number | string;
  paidPrice?: number | string;
};

export type IyzicoRetrieveResult = {
  status?: string;
  errorCode?: string;
  errorMessage?: string;
  paymentStatus?: string;
  conversationId?: string;
  basketId?: string;
  token?: string;
  price?: number | string;
  paidPrice?: number | string;
  currency?: string;
  paymentId?: string | number;
  fraudStatus?: number;
  itemTransactions?: IyzicoItemTransaction[];
};

export type OrderToVerify = {
  /** Sipariş numarası: `conversationId` ve `basketId` olarak iyzico'ya gönderilir. */
  number: string;
  totalMinor: number;
  currency: string;
  token: string;
};

export type VerifyFailureReason =
  | "PAYMENT_FAILED"
  | "TOKEN_MISMATCH"
  | "CONVERSATION_MISMATCH"
  | "BASKET_MISMATCH"
  | "AMOUNT_MISMATCH"
  | "CURRENCY_MISMATCH"
  | "MISSING_PAYMENT_ID"
  | "FRAUD_STATUS";

export type VerifyResult =
  | { ok: true; paymentId: string; paidPriceMinor: number }
  | {
      ok: false;
      reason: VerifyFailureReason;
      /** Kart çekimi gerçekleşti mi? `true` ise (doğrulama başarısız olsa da) para iade/iptal edilmeli. */
      captured: boolean;
      paymentId: string | null;
      errorCode: string | null;
      errorMessage: string | null;
    };

function toMinor(value: number | string | undefined): number | null {
  if (value === undefined || value === null || value === "") return null;
  const numeric = Number(value);
  return Number.isFinite(numeric) ? tl(numeric) : null;
}

function text(value: string | number | undefined | null): string | null {
  if (value === undefined || value === null) return null;
  const out = String(value).trim();
  return out === "" ? null : out;
}

/** Banka/kart çekimi gerçekleşti: sorgu başarılı VE ödeme durumu SUCCESS. */
export function isCaptured(result: IyzicoRetrieveResult): boolean {
  return result.status === "success" && result.paymentStatus === "SUCCESS";
}

export function verifyRetrieve(result: IyzicoRetrieveResult, order: OrderToVerify): VerifyResult {
  const captured = isCaptured(result);
  const paymentId = text(result.paymentId);
  const fail = (reason: VerifyFailureReason): VerifyResult => ({
    ok: false,
    reason,
    captured,
    paymentId,
    errorCode: text(result.errorCode),
    errorMessage: text(result.errorMessage)?.slice(0, 300) ?? null,
  });

  if (!captured) return fail("PAYMENT_FAILED");
  // Fail-closed: token eksikse de red (sahte yanıt, başka oturumun sonucu).
  if (result.token !== order.token) return fail("TOKEN_MISMATCH");
  if (result.conversationId !== order.number) return fail("CONVERSATION_MISMATCH");
  if (result.basketId !== order.number) return fail("BASKET_MISMATCH");
  if (result.currency !== order.currency) return fail("CURRENCY_MISMATCH");

  const price = toMinor(result.price);
  const paidPrice = toMinor(result.paidPrice);
  if (price !== order.totalMinor || paidPrice !== order.totalMinor) return fail("AMOUNT_MISMATCH");

  // 1 = temiz; -1 = sahtekârlık şüphesi; 0 = inceleme bekliyor → sevkiyata uygun değil.
  if (result.fraudStatus !== undefined && result.fraudStatus !== 1) return fail("FRAUD_STATUS");
  if (!paymentId) return fail("MISSING_PAYMENT_ID");

  return { ok: true, paymentId, paidPriceMinor: paidPrice };
}

export type StoredPaymentRaw = {
  status: string | null;
  paymentStatus: string | null;
  paymentId: string | null;
  conversationId: string | null;
  basketId: string | null;
  currency: string | null;
  priceMinor: number | null;
  paidPriceMinor: number | null;
  fraudStatus: number | null;
  errorCode: string | null;
  errorMessage: string | null;
  itemTransactions: { itemId: string | null; paymentTransactionId: string | null; paidPriceMinor: number | null }[];
};

/**
 * `Payment.raw`'a yazılacak sadeleştirilmiş kayıt. Kart bilgisi (BIN, son 4 hane, kart sahibi)
 * KASITLI olarak alınmaz; yalnız iade için gereken işlem kimlikleri tutulur.
 */
export function pickStoredRaw(result: IyzicoRetrieveResult): StoredPaymentRaw {
  return {
    status: text(result.status),
    paymentStatus: text(result.paymentStatus),
    paymentId: text(result.paymentId),
    conversationId: text(result.conversationId),
    basketId: text(result.basketId),
    currency: text(result.currency),
    priceMinor: toMinor(result.price),
    paidPriceMinor: toMinor(result.paidPrice),
    fraudStatus: typeof result.fraudStatus === "number" ? result.fraudStatus : null,
    errorCode: text(result.errorCode),
    errorMessage: text(result.errorMessage)?.slice(0, 300) ?? null,
    itemTransactions: (result.itemTransactions ?? []).slice(0, 60).map((tx) => ({
      itemId: text(tx.itemId),
      paymentTransactionId: text(tx.paymentTransactionId),
      paidPriceMinor: toMinor(tx.paidPrice),
    })),
  };
}

export type RetrieveClass =
  /** Kesin sonuç: kart çekimi gerçekleşti (doğrulamaya geçilir). */
  | "SUCCESS"
  /** Kesin ret: kalıcı FAILURE yazılabilir. */
  | "DECLINED"
  /** Belirsiz (geçici iş hatası, ara durum): Payment INIT kalır, webhook/yeniden callback tekrar sorar. */
  | "UNKNOWN";

/**
 * iyzico bankasal ret kodları (kart reddi, yetersiz bakiye, 3DS başarısız...). Burada olmayan her `status: failure`
 * yanıtı geçici sayılır: yanlışlıkla kalıcı FAILURE yazıp sonradan başarılı olan ödemeyi kaçırmamak için.
 */
export const KNOWN_DECLINE_ERROR_CODES: ReadonlySet<string> = new Set([
  "10005", "10012", "10034", "10041", "10043", "10051", "10054", "10057", "10058", "10093",
  "10201", "10202", "10203", "10204", "10205", "10206", "10207", "10208", "10209", "10210",
  "10211", "10212", "10213", "10214", "10215", "10216", "10217", "10218", "10219", "10220",
]);

/** Belirsiz yanıt bu süreden (token ömrü ~30 dk + pay) sonra kesin ret sayılır: kullanıcı sonsuza dek beklemesin. */
export const UNDECIDED_GIVE_UP_MS = 45 * 60 * 1000;

export function classifyRetrieve(result: IyzicoRetrieveResult, ageMs: number): RetrieveClass {
  if (isCaptured(result)) return "SUCCESS";
  if (result.status === "success" && result.paymentStatus === "FAILURE") return "DECLINED";
  if (result.status === "failure" && result.errorCode && KNOWN_DECLINE_ERROR_CODES.has(String(result.errorCode))) {
    return "DECLINED";
  }
  return ageMs >= UNDECIDED_GIVE_UP_MS ? "DECLINED" : "UNKNOWN";
}

/**
 * Webhook imzası ZORUNLU mu? Canlı iyzico + production için evet (imzasız istek 401). Sandbox/sahte kipte imza
 * isteğe bağlıdır (hesapta özellik kapalı olabilir); yük her durumda yalnız ipucudur, sonuç `retrieve` ile doğrulanır.
 */
export function isWebhookSignatureRequired(input: {
  nodeEnv: string | undefined;
  mode: "fake" | "iyzico";
  live: boolean;
}): boolean {
  return input.nodeEnv === "production" && input.mode === "iyzico" && input.live;
}

/** Webhook imzası (X-IYZ-SIGNATURE-V3) için birleştirilecek metin — sıra iyzico belgesindeki gibi. */
export function webhookSignaturePayload(input: {
  secretKey: string;
  iyziEventType: string;
  iyziPaymentId: string | number;
  token: string;
  paymentConversationId: string;
  status: string;
}): string {
  return (
    input.secretKey +
    input.iyziEventType +
    String(input.iyziPaymentId) +
    input.token +
    input.paymentConversationId +
    input.status
  );
}
