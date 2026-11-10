import "server-only";
import { randomUUID } from "node:crypto";
import { minorToDecimalString } from "@/lib/money";
import type { IyzicoRetrieveResult } from "./iyzico-result";
import type { CheckoutFormRequest, PaymentProvider } from "./provider";

/**
 * Sahte ödeme sağlayıcısı — YALNIZ e2e (`E2E_TEST_MODE=1` + yerel adresler; bkz. `isFakePaymentProviderAllowed`).
 * Hiçbir ağ çağrısı yapmaz. Sahte "ödeme formu" callback'e token POST eden bir düğmedir.
 * Başarısızlık simülasyonu: alıcı soyadı `ODEMEHATA` ise token `_fail` ile biter ve `retrieve` ödeme hatası döner.
 * Durum bellektedir (tek süreç); sunucu yeniden başlarsa bilinmeyen token → başarısız.
 */

type FakeSession = { orderNumber: string; priceMinor: number; fail: boolean };
const globalForFake = globalThis as unknown as { __fakeIyzico?: Map<string, FakeSession> };
const sessions: Map<string, FakeSession> = (globalForFake.__fakeIyzico ??= new Map());

export const FAKE_FAIL_SURNAME = "ODEMEHATA";

export function createFakeProvider(): PaymentProvider {
  return {
    async initializeCheckoutForm(request: CheckoutFormRequest) {
      const fail = request.buyer.surname === FAKE_FAIL_SURNAME;
      const token = `fake_${randomUUID()}${fail ? "_fail" : ""}`;
      sessions.set(token, { orderNumber: request.orderNumber, priceMinor: request.priceMinor, fail });
      if (sessions.size > 500) sessions.delete(sessions.keys().next().value as string);
      const checkoutFormContent =
        `<form method="POST" action="/api/payments/iyzico/callback" data-fake-iyzico>` +
        `<input type="hidden" name="token" value="${token}">` +
        `<button type="submit">Ödemeyi tamamla (TEST)</button></form>`;
      return { ok: true as const, token, checkoutFormContent };
    },

    async retrieveCheckoutForm({ token }): Promise<IyzicoRetrieveResult> {
      const session = sessions.get(token);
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
