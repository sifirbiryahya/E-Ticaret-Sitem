import "server-only";
import { getAuthEnv } from "@/lib/env";
import { minorToDecimalString } from "@/lib/money";
import { createDemoToken, readDemoToken } from "./demo-token";
import type { IyzicoRetrieveResult } from "./iyzico-result";
import type { CheckoutFormRequest, PaymentProvider } from "./provider";

/**
 * Sahte/demo ödeme sağlayıcısı. İki durumda seçilir (bkz. `getPaymentEnv`):
 *  - e2e: `E2E_TEST_MODE=1` + yerel adresler;
 *  - demo site: `PAYMENT_PROVIDER=demo` (barındırıcıda da çalışır).
 * Hiçbir ağ çağrısı ve KART BİLGİSİ yoktur. "Ödeme formu", callback'e imzalı token POST eden bir düğmedir.
 * Token DURUMSUZ ve imzalıdır (`demo-token.ts`): sunucusuz/çok örnekli barındırmada da doğrulanır.
 * Başarısızlık simülasyonu: alıcı soyadı `ODEMEHATA` ise token "fail" işaretlidir ve `retrieve` ödeme hatası döner.
 */

export const FAKE_FAIL_SURNAME = "ODEMEHATA";

const DEMO_NOTICE =
  `<p data-demo-notice class="mb-3 text-13 text-co-subtle">` +
  `<strong class="text-co-primary">TEST MODU:</strong> gerçek ödeme alınmaz ve kart bilgisi istenmez. ` +
  `Başarısız ödemeyi denemek için teslimat adımında soyadı olarak <strong>${FAKE_FAIL_SURNAME}</strong> yazın.` +
  `</p>`;

function secret(): string {
  return getAuthEnv().BETTER_AUTH_SECRET;
}

export function createFakeProvider(): PaymentProvider {
  return {
    async initializeCheckoutForm(request: CheckoutFormRequest) {
      const token = createDemoToken(
        {
          orderNumber: request.orderNumber,
          priceMinor: request.priceMinor,
          fail: request.buyer.surname === FAKE_FAIL_SURNAME,
        },
        secret(),
      );
      const checkoutFormContent =
        DEMO_NOTICE +
        `<form method="POST" action="/api/payments/iyzico/callback" data-fake-iyzico>` +
        `<input type="hidden" name="token" value="${token}">` +
        `<button type="submit">Ödemeyi tamamla (TEST)</button></form>`;
      return { ok: true as const, token, checkoutFormContent };
    },

    async retrieveCheckoutForm({ token }): Promise<IyzicoRetrieveResult> {
      const session = readDemoToken(token, secret());
      if (!session || session.fail) {
        return { status: "success", paymentStatus: "FAILURE", errorCode: "FAKE", errorMessage: "Test ödemesi reddedildi" };
      }
      const price = Number(minorToDecimalString(session.priceMinor));
      return {
        status: "success",
        paymentStatus: "SUCCESS",
        conversationId: session.orderNumber,
        basketId: session.orderNumber,
        token,
        price,
        paidPrice: price,
        currency: "TRY",
        paymentId: `fakepay-${session.orderNumber}`,
        fraudStatus: 1,
        itemTransactions: [
          { itemId: "fake", paymentTransactionId: `faketx-${session.orderNumber}`, price, paidPrice: price },
        ],
      };
    },

    async cancelPayment() {
      return { ok: true as const };
    },

    async refundPayment() {
      return { ok: true as const };
    },
  };
}
