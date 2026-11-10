import type { BasketItem } from "@/lib/checkout";
import type { IyzicoRetrieveResult } from "./iyzico-result";

/** Ödeme sağlayıcısı arayüzü: gerçek iyzico sarmalayıcısı ve e2e için sahte sağlayıcı aynı sözleşmeyi uygular. */

export type CheckoutFormRequest = {
  /** Sipariş numarası: iyzico'da hem `conversationId` hem `basketId`. */
  orderNumber: string;
  priceMinor: number;
  callbackUrl: string;
  buyer: {
    id: string;
    name: string;
    surname: string;
    email: string;
    gsmNumber: string;
    identityNumber: string;
    registrationAddress: string;
    city: string;
    zipCode: string;
    ip: string;
  };
  address: { contactName: string; address: string; city: string; zipCode: string };
  basketItems: readonly BasketItem[];
};

export type CheckoutFormResult =
  | { ok: true; token: string; checkoutFormContent: string }
  | { ok: false; errorCode: string | null; errorMessage: string | null };

export type ReverseResult = { ok: true } | { ok: false; errorCode: string | null; errorMessage: string | null };

export interface PaymentProvider {
  initializeCheckoutForm(request: CheckoutFormRequest): Promise<CheckoutFormResult>;
  /** Taşıma hatasında FIRLATIR (çağıran "beklemede" sayar); iş hatasında `status: "failure"` döner. */
  retrieveCheckoutForm(input: { token: string; conversationId: string }): Promise<IyzicoRetrieveResult>;
  /** Aynı gün iptal (tam tutar). */
  cancelPayment(input: { paymentId: string; conversationId: string; ip: string }): Promise<ReverseResult>;
  /** Kalem bazlı iade (gün sonrası). */
  refundPayment(input: {
    paymentTransactionId: string;
    priceMinor: number;
    conversationId: string;
    ip: string;
  }): Promise<ReverseResult>;
}
