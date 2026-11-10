import "server-only";
import { toIyzicoPrice } from "@/lib/checkout";
import { getPaymentEnv, type IyzicoEnv } from "@/lib/env";
import { createFakeProvider } from "./fake-provider";
import type { IyzicoRetrieveResult } from "./iyzico-result";
import type { CheckoutFormRequest, PaymentProvider, ReverseResult } from "./provider";

/**
 * iyzico sarmalayıcısı (`iyzipay@2.0.71`). Kart verisi sunucumuza hiç girmez: iyzico'nun barındırdığı
 * Checkout Form kullanılır. Sır/anahtar yalnız `getPaymentEnv()` üzerinden okunur.
 * Sürüm: yükseltme yok (STACK-LOCK).
 */

/** Ağ isteği takılırsa callback/sunucu eylemi askıda kalmasın. */
const REQUEST_TIMEOUT_MS = 20_000;

/** Kimlik doğrulamasız çağrılarda kimlik numarası: iyzico alanı zorunlu tutar; gerçek TCKN toplamıyoruz. */
export const IYZICO_PLACEHOLDER_IDENTITY_NUMBER = "11111111111";

type IyzipayInstance = InstanceType<typeof import("iyzipay")>;
type Call = (client: IyzipayInstance, done: (error: unknown, result: Record<string, unknown> | undefined) => void) => void;

const globalForIyzico = globalThis as unknown as { iyzipayClient?: { key: string; client: IyzipayInstance } };

async function getClient(env: IyzicoEnv): Promise<IyzipayInstance> {
  const key = `${env.baseUrl}|${env.apiKey}`;
  const cached = globalForIyzico.iyzipayClient;
  if (cached?.key === key) return cached.client;
  // Dinamik içe aktarma: paket yalnız gerçekten ödeme yapılırken yüklenir (Next'te harici paket, bkz. next.config).
  const mod = (await import("iyzipay")) as unknown as { default?: typeof import("iyzipay") } & typeof import("iyzipay");
  const Ctor = mod.default ?? mod;
  const client = new Ctor({ apiKey: env.apiKey, secretKey: env.secretKey, uri: env.baseUrl });
  globalForIyzico.iyzipayClient = { key, client };
  return client;
}

async function call(env: IyzicoEnv, invoke: Call): Promise<Record<string, unknown>> {
  const client = await getClient(env);
  return new Promise<Record<string, unknown>>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("iyzico isteği zaman aşımına uğradı")), REQUEST_TIMEOUT_MS);
    invoke(client, (error, result) => {
      clearTimeout(timer);
      if (error) return reject(error instanceof Error ? error : new Error("iyzico isteği başarısız"));
      if (!result || typeof result !== "object") return reject(new Error("iyzico boş yanıt döndü"));
      resolve(result);
    });
  });
}

function str(value: unknown): string | null {
  return typeof value === "string" || typeof value === "number" ? String(value) : null;
}

function reverseFrom(result: Record<string, unknown>): ReverseResult {
  if (result.status === "success") return { ok: true };
  return { ok: false, errorCode: str(result.errorCode), errorMessage: str(result.errorMessage) };
}

function createIyzicoProvider(env: IyzicoEnv): PaymentProvider {
  return {
    async initializeCheckoutForm(request: CheckoutFormRequest) {
      const price = toIyzicoPrice(request.priceMinor);
      const result = await call(env, (client, done) =>
        client.checkoutFormInitialize.create(
          {
            locale: "tr",
            conversationId: request.orderNumber,
            price,
            paidPrice: price,
            currency: "TRY",
            basketId: request.orderNumber,
            paymentGroup: "PRODUCT",
            callbackUrl: request.callbackUrl,
            // Taksit komisyonu paidPrice'ı değiştirmesin (doğrulamada paidPrice == toplam aranır).
            enabledInstallments: [1],
            // 3D Secure zorunlu.
            forceThreeDS: 1,
            buyer: {
              id: request.buyer.id,
              name: request.buyer.name,
              surname: request.buyer.surname,
              email: request.buyer.email,
              gsmNumber: request.buyer.gsmNumber,
              identityNumber: request.buyer.identityNumber,
              registrationAddress: request.buyer.registrationAddress,
              city: request.buyer.city,
              country: "Turkey",
              zipCode: request.buyer.zipCode,
              ip: request.buyer.ip,
            },
            shippingAddress: { ...request.address, country: "Turkey" },
            billingAddress: { ...request.address, country: "Turkey" },
            basketItems: request.basketItems.map((item) => ({
              id: item.id,
              name: item.name,
              category1: item.itemType === "VIRTUAL" ? "Kargo" : "Giyim",
              itemType: item.itemType,
              price: toIyzicoPrice(item.priceMinor),
            })),
          },
          done,
        ),
      );
      const token = str(result.token);
      const content = str(result.checkoutFormContent);
      if (result.status === "success" && token && content) {
        return { ok: true as const, token, checkoutFormContent: content };
      }
      return { ok: false as const, errorCode: str(result.errorCode), errorMessage: str(result.errorMessage) };
    },

    async retrieveCheckoutForm({ token, conversationId }) {
      const result = await call(env, (client, done) =>
        client.checkoutForm.retrieve({ locale: "tr", conversationId, token }, done),
      );
      return result as IyzicoRetrieveResult;
    },

    async cancelPayment({ paymentId, conversationId, ip }) {
      const result = await call(env, (client, done) =>
        client.cancel.create(
          { locale: "tr", conversationId, paymentId, ip, reason: "other", description: "Stok yetersizliği / doğrulama hatası" },
          done,
        ),
      );
      return reverseFrom(result);
    },

    async refundPayment({ paymentTransactionId, priceMinor, conversationId, ip }) {
      const result = await call(env, (client, done) =>
        client.refund.create(
          {
            locale: "tr",
            conversationId,
            paymentTransactionId,
            price: toIyzicoPrice(priceMinor),
            currency: "TRY",
            ip,
            reason: "other",
            description: "Stok yetersizliği / doğrulama hatası",
          },
          done,
        ),
      );
      return reverseFrom(result);
    },
  };
}

/** Kip `getPaymentEnv()`'den: e2e'de (yerel + E2E_TEST_MODE=1) sahte, aksi halde gerçek iyzico. */
export function getPaymentProvider(): PaymentProvider {
  const env = getPaymentEnv();
  return env.mode === "fake" ? createFakeProvider() : createIyzicoProvider(env);
}

/** Callback adresi: sabit site tabanı + sabit yol (başlıklardan türetilmez). */
export function getCallbackUrl(): string {
  return `${getPaymentEnv().siteUrl}/api/payments/iyzico/callback`;
}
