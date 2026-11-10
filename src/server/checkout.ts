import "server-only";
import { computeCheckoutTotals, distributeBasket, findOverStock, type CheckoutLine } from "@/lib/checkout";
import { couponRejectionMessage } from "@/lib/coupon";
import { getPaymentEnv } from "@/lib/env";
import type { DiscountRule } from "@/lib/pricing";
import { IYZICO_PLACEHOLDER_IDENTITY_NUMBER, getCallbackUrl, getPaymentProvider } from "@/lib/payments/iyzico";
import { fieldErrors } from "@/lib/validators/auth";
import { TERMS_VERSION, checkoutSessionSchema } from "@/lib/validators/checkout";
import { createAddress } from "./addresses";
import { getCartPricing } from "./cart";
import { checkCoupon } from "./coupons";
import { getDb } from "./db";
import type { CartPriceDTO } from "./dto";
import { RATE_RULES, checkRateLimit } from "./rate-limit";

/**
 * Ödeme oturumu: sepeti DB'den yeniden fiyatlar, siparişi (PENDING_PAYMENT) + ödeme kaydını (INIT) yazar,
 * iyzico Checkout Form'unu başlatır. İSTEMCİDEN YALNIZ `variantId/qty/upsellOf`, adres, e-posta, kupon KODU ve
 * onaylar alınır; fiyat, indirim, kargo ve toplam her zaman burada hesaplanır.
 */

export type CheckoutContext = {
  /** Oturumdaki kullanıcı (misafirde `null`). Girişli kullanıcıda e-posta oturumdan alınır. */
  user: { id: string; email: string } | null;
  /** Güvenilir başlıktan okunmuş istemci IP'si (iyzico `buyer.ip` için; oran sınırı anahtarı). */
  ip: string | null;
  /** Oran sınırı kimliği (`rateLimitIdentityFrom`): güvenilir IP ya da `null` (ortak sıkı kova). */
  rateLimitKey: string | null;
};

export type CheckoutSessionResult =
  | {
      ok: true;
      orderNumber: string;
      /** iyzico form token'ı. */
      token: string;
      /** iyzico'nun gömülü form betiği (HTML). İstemci güvenle enjekte edip betiği çalıştırır. */
      checkoutFormContent: string;
      /** Demo/sahte ödeme kipi: arayüz "TEST MODU" uyarısı gösterir, kart bilgisi istenmez. */
      demo: boolean;
      totals: { subtotalMinor: number; discountMinor: number; shippingMinor: number; totalMinor: number };
    }
  | {
      ok: false;
      code: "INVALID_INPUT" | "RATE_LIMITED" | "CART_CHANGED" | "COUPON_INVALID" | "PAYMENT_UNAVAILABLE";
      /** Kullanıcıya gösterilecek Türkçe mesaj. */
      message: string;
      /** Alan yolu (`address.postalCode`, `email`, `couponCode`…) → mesaj. */
      fieldErrors?: Record<string, string>;
      retryAfterSeconds?: number;
      /** `CART_CHANGED`: güncel sepet fiyatlaması (istemci sepeti buna göre düzeltir). */
      cart?: CartPriceDTO;
    };

const FALLBACK_IP = "127.0.0.1";

function itemName(line: { name: string; colorName: string | null; sizeLabel: string; qty: number }): string {
  const parts = [line.name, line.colorName, line.sizeLabel].filter(Boolean).join(" - ");
  return `${parts}${line.qty > 1 ? ` x${line.qty}` : ""}`.slice(0, 100);
}

export async function createCheckoutSession(raw: unknown, context: CheckoutContext): Promise<CheckoutSessionResult> {
  const limit = await checkRateLimit(RATE_RULES.checkoutSession, context.rateLimitKey);
  if (!limit.allowed) {
    return {
      ok: false,
      code: "RATE_LIMITED",
      message: "Çok fazla deneme yaptınız. Lütfen biraz bekleyip tekrar deneyin.",
      retryAfterSeconds: limit.retryAfterSeconds,
    };
  }

  const parsed = checkoutSessionSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      code: "INVALID_INPUT",
      message: "Lütfen formdaki hataları düzeltin.",
      fieldErrors: fieldErrors(parsed.error),
    };
  }
  const input = parsed.data;

  const email = context.user?.email ?? input.email;
  if (!email) {
    return {
      ok: false,
      code: "INVALID_INPUT",
      message: "Lütfen formdaki hataları düzeltin.",
      fieldErrors: { email: "E-posta adresi gerekli" },
    };
  }

  // 1) Sepet: DB'den yeniden fiyatlanır. Değişiklik varsa ödeme başlamaz, güncel sepet döner.
  const pricing = await getCartPricing(input.lines);
  const changed =
    pricing.lines.length === 0 ||
    pricing.blocked ||
    pricing.unavailable.length > 0 ||
    pricing.lines.some((line) => line.issue === "QTY_REDUCED" || line.issue === "OUT_OF_STOCK") ||
    // Aynı varyantın birden çok satırı (normal + çapraz satış) toplamda stoğu aşıyor mu?
    findOverStock(pricing.lines).length > 0;
  if (changed) {
    return {
      ok: false,
      code: "CART_CHANGED",
      message: "Sepetinizdeki ürünlerin stok ya da fiyat durumu değişti. Lütfen sepetinizi gözden geçirin.",
      cart: pricing,
    };
  }

  // 2) Kupon (yalnız kod gelir; kurallar ve tutar DB'den).
  let rule: DiscountRule | undefined;
  let couponCode: string | null = null;
  if (input.couponCode) {
    const check = await checkCoupon(input.couponCode, pricing.subtotalMinor);
    if (!check.ok) {
      const message = couponRejectionMessage(check);
      return { ok: false, code: "COUPON_INVALID", message, fieldErrors: { couponCode: message } };
    }
    rule = check.rule;
    couponCode = check.code;
  }

  // 3) Toplamlar + iyzico sepet kalemleri (toplamları birbirine eşit).
  const totals = computeCheckoutTotals({
    lines: pricing.lines.map((line) => ({ unitPriceMinor: line.unitPriceMinor, qty: line.qty })),
    discount: rule,
  });
  const checkoutLines: CheckoutLine[] = pricing.lines.map((line) => ({
    id: `${line.variantId}${line.isUpsell ? ":u" : ""}`,
    name: itemName(line),
    unitPriceMinor: line.unitPriceMinor,
    qty: line.qty,
  }));
  const basketItems = distributeBasket({
    lines: checkoutLines,
    discountMinor: totals.discountMinor,
    shippingMinor: totals.shippingMinor,
  });

  const db = getDb();
  const variants = await db.variant.findMany({
    where: { id: { in: pricing.lines.map((line) => line.variantId) } },
    select: { id: true, productId: true },
  });
  const productIdByVariant = new Map(variants.map((variant) => [variant.id, variant.productId]));
  if (pricing.lines.some((line) => !productIdByVariant.has(line.variantId))) {
    return {
      ok: false,
      code: "CART_CHANGED",
      message: "Sepetinizdeki ürünlerin durumu değişti. Lütfen sepetinizi gözden geçirin.",
      cart: pricing,
    };
  }

  const { address } = input;
  const addressJson = {
    firstName: address.firstName,
    lastName: address.lastName,
    line1: address.line1,
    line2: address.line2,
    postalCode: address.postalCode,
    district: address.district,
    city: address.city,
    phone: address.phone,
  };
  const ip = context.ip ?? FALLBACK_IP;

  // 4) Sipariş + ödeme kaydı tek işlemde (sipariş no: sequence).
  const order = await db.$transaction(async (tx) => {
    const [{ n }] = await tx.$queryRaw<{ n: bigint }[]>`SELECT nextval('order_number_seq') AS n`;
    const number = `TR-${n}`;
    return tx.order.create({
      data: {
        number,
        userId: context.user?.id ?? null,
        email,
        phone: address.phone,
        contactName: `${address.firstName} ${address.lastName}`,
        status: "PENDING_PAYMENT",
        subtotalMinor: totals.subtotalMinor,
        discountMinor: totals.discountMinor,
        shippingMinor: totals.shippingMinor,
        totalMinor: totals.totalMinor,
        currency: "TRY",
        discountCode: couponCode,
        shippingAddress: addressJson,
        billingAddress: addressJson,
        termsAcceptedAt: new Date(),
        termsVersion: TERMS_VERSION,
        buyerIp: ip,
        items: {
          create: pricing.lines.map((line) => ({
            productId: productIdByVariant.get(line.variantId) as string,
            variantId: line.variantId,
            nameSnapshot: line.name,
            colorSnapshot: line.colorName,
            sizeSnapshot: line.sizeLabel,
            imageSnapshot: line.image?.url ?? null,
            skuSnapshot: line.sku,
            unitPriceMinor: line.unitPriceMinor,
            qty: line.qty,
            isUpsell: line.isUpsell,
          })),
        },
        payment: { create: { conversationId: number, provider: getPaymentEnv().mode === "fake" ? "fake" : "iyzico", status: "INIT" } },
      },
      select: { id: true, number: true },
    });
  });

  // 5) iyzico Checkout Form (ağ çağrısı işlem DIŞINDA).
  const failInit = async (errorCode: string, errorMessage: string | null): Promise<CheckoutSessionResult> => {
    await db.payment.updateMany({
      where: { orderId: order.id, status: "INIT" },
      data: { status: "FAILURE", errorCode, errorMessage },
    });
    return {
      ok: false,
      code: "PAYMENT_UNAVAILABLE",
      message: "Ödeme formu şu anda açılamadı. Lütfen birazdan tekrar deneyin.",
    };
  };

  try {
    const result = await getPaymentProvider().initializeCheckoutForm({
      orderNumber: order.number,
      priceMinor: totals.totalMinor,
      callbackUrl: getCallbackUrl(),
      buyer: {
        id: context.user?.id ?? `guest-${order.id}`,
        name: address.firstName,
        surname: address.lastName,
        email,
        gsmNumber: address.phone,
        identityNumber: IYZICO_PLACEHOLDER_IDENTITY_NUMBER,
        registrationAddress: [address.line1, address.line2].filter(Boolean).join(" "),
        city: address.city,
        zipCode: address.postalCode,
        ip,
      },
      address: {
        contactName: `${address.firstName} ${address.lastName}`,
        address: [address.line1, address.line2].filter(Boolean).join(" "),
        city: address.city,
        zipCode: address.postalCode,
      },
      basketItems,
    });
    if (!result.ok) {
      console.error("[checkout] iyzico form başlatılamadı", order.number, result.errorCode);
      return failInit(result.errorCode ?? "INIT_FAILED", result.errorMessage);
    }

    await db.payment.update({ where: { orderId: order.id }, data: { token: result.token } });

    // 6) "Adresi kaydet" (yalnız girişli kullanıcı; limit/doğrulama hatası ödemeyi engellemez).
    if (context.user && input.saveAddress) {
      try {
        await createAddress(context.user.id, {
          ...address,
          title: input.addressTitle ?? "Adres",
          isDefault: false,
        });
      } catch (error) {
        console.error("[checkout] adres kaydedilemedi", error instanceof Error ? error.message : "bilinmiyor");
      }
    }

    return {
      ok: true,
      orderNumber: order.number,
      token: result.token,
      checkoutFormContent: result.checkoutFormContent,
      demo: getPaymentEnv().mode === "fake",
      totals: {
        subtotalMinor: totals.subtotalMinor,
        discountMinor: totals.discountMinor,
        shippingMinor: totals.shippingMinor,
        totalMinor: totals.totalMinor,
      },
    };
  } catch (error) {
    console.error("[checkout] ödeme başlatma hatası", order.number, error instanceof Error ? error.message : "bilinmiyor");
    return failInit("INIT_ERROR", null);
  }
}
