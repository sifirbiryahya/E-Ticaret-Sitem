import { describe, expect, it } from "vitest";
import {
  UNDECIDED_GIVE_UP_MS,
  classifyRetrieve,
  isCaptured,
  isWebhookSignatureRequired,
  pickStoredRaw,
  verifyRetrieve,
  webhookSignaturePayload,
  type IyzicoRetrieveResult,
  type OrderToVerify,
} from "./iyzico-result";

const order: OrderToVerify = { number: "TR-100001", totalMinor: 124_900, currency: "TRY", token: "tok-1" };

const success: IyzicoRetrieveResult = {
  status: "success",
  paymentStatus: "SUCCESS",
  conversationId: "TR-100001",
  basketId: "TR-100001",
  token: "tok-1",
  price: 1249,
  paidPrice: 1249,
  currency: "TRY",
  paymentId: 987654321,
  fraudStatus: 1,
  itemTransactions: [{ itemId: "v1", paymentTransactionId: 111, price: 1249, paidPrice: 1249 }],
};

describe("verifyRetrieve()", () => {
  it("accepts a matching successful payment (number or string prices)", () => {
    expect(verifyRetrieve(success, order)).toEqual({ ok: true, paymentId: "987654321", paidPriceMinor: 124_900 });
    expect(verifyRetrieve({ ...success, price: "1249.0", paidPrice: "1249.00" }, order).ok).toBe(true);
  });

  it("handles float drift in decimal prices", () => {
    expect(verifyRetrieve({ ...success, price: 10.05, paidPrice: 10.05 }, { ...order, totalMinor: 1_005 }).ok).toBe(true);
    expect(verifyRetrieve({ ...success, price: 1.1, paidPrice: 1.1 }, { ...order, totalMinor: 110 }).ok).toBe(true);
  });

  it("flags a failed payment as not captured, keeping iyzico's error", () => {
    const result = verifyRetrieve(
      { status: "success", paymentStatus: "FAILURE", errorCode: "10051", errorMessage: "Yetersiz bakiye" },
      order,
    );
    expect(result).toMatchObject({
      ok: false,
      reason: "PAYMENT_FAILED",
      captured: false,
      errorCode: "10051",
      errorMessage: "Yetersiz bakiye",
    });
    expect(verifyRetrieve({ status: "failure", errorCode: "1" }, order)).toMatchObject({
      ok: false,
      reason: "PAYMENT_FAILED",
      captured: false,
    });
  });

  it("rejects a mismatching amount but marks the money as captured (needs reversal)", () => {
    expect(verifyRetrieve({ ...success, paidPrice: 1249.5 }, order)).toMatchObject({
      ok: false,
      reason: "AMOUNT_MISMATCH",
      captured: true,
      paymentId: "987654321",
    });
    expect(verifyRetrieve({ ...success, price: 1000 }, order)).toMatchObject({ reason: "AMOUNT_MISMATCH" });
    expect(verifyRetrieve({ ...success, paidPrice: undefined }, order)).toMatchObject({ reason: "AMOUNT_MISMATCH" });
  });

  it("rejects mismatching conversationId, basketId, token and currency", () => {
    expect(verifyRetrieve({ ...success, conversationId: "TR-100002" }, order)).toMatchObject({
      reason: "CONVERSATION_MISMATCH",
      captured: true,
    });
    expect(verifyRetrieve({ ...success, basketId: "TR-100002" }, order)).toMatchObject({ reason: "BASKET_MISMATCH" });
    expect(verifyRetrieve({ ...success, token: "other" }, order)).toMatchObject({ reason: "TOKEN_MISMATCH" });
    expect(verifyRetrieve({ ...success, currency: "USD" }, order)).toMatchObject({ reason: "CURRENCY_MISMATCH" });
  });

  it("rejects non-clean fraud status and a missing paymentId", () => {
    expect(verifyRetrieve({ ...success, fraudStatus: -1 }, order)).toMatchObject({ reason: "FRAUD_STATUS" });
    expect(verifyRetrieve({ ...success, fraudStatus: 0 }, order)).toMatchObject({ reason: "FRAUD_STATUS" });
    expect(verifyRetrieve({ ...success, paymentId: undefined }, order)).toMatchObject({ reason: "MISSING_PAYMENT_ID" });
  });

  it("is a pure function: the same result verifies the same way twice (replay)", () => {
    expect(verifyRetrieve(success, order)).toEqual(verifyRetrieve(success, order));
  });
});

describe("isCaptured()", () => {
  it("needs both success status and SUCCESS payment status", () => {
    expect(isCaptured(success)).toBe(true);
    expect(isCaptured({ ...success, paymentStatus: "INIT_THREEDS" })).toBe(false);
    expect(isCaptured({ ...success, status: "failure" })).toBe(false);
  });
});

describe("pickStoredRaw()", () => {
  it("keeps transaction ids for refunds and no card fields", () => {
    const raw = pickStoredRaw({
      ...success,
      // iyzico yanıtında bulunan kart alanları: saklanmamalı
      ...({ binNumber: "552879", lastFourDigits: "0008", cardAssociation: "MASTER_CARD" } as object),
    });
    expect(raw.paymentId).toBe("987654321");
    expect(raw.itemTransactions).toEqual([{ itemId: "v1", paymentTransactionId: "111", paidPriceMinor: 124_900 }]);
    expect(JSON.stringify(raw)).not.toMatch(/552879|0008|MASTER_CARD/);
  });
});

describe("webhookSignaturePayload()", () => {
  it("concatenates in the documented order", () => {
    expect(
      webhookSignaturePayload({
        secretKey: "S",
        iyziEventType: "CHECKOUT_FORM_AUTH",
        iyziPaymentId: 123,
        token: "T",
        paymentConversationId: "TR-1",
        status: "SUCCESS",
      }),
    ).toBe("SCHECKOUT_FORM_AUTH123TTR-1SUCCESS");
  });
});

describe("verifyRetrieve() token (fail-closed)", () => {
  it("rejects a response without a token", () => {
    expect(verifyRetrieve({ ...success, token: undefined }, order)).toMatchObject({
      ok: false,
      reason: "TOKEN_MISMATCH",
      captured: true,
    });
  });
});

describe("classifyRetrieve()", () => {
  const FRESH = 60_000;
  it("classifies captured payments as SUCCESS", () => {
    expect(classifyRetrieve(success, FRESH)).toBe("SUCCESS");
  });

  it("treats paymentStatus FAILURE and known bank decline codes as DECLINED", () => {
    expect(classifyRetrieve({ status: "success", paymentStatus: "FAILURE" }, FRESH)).toBe("DECLINED");
    expect(classifyRetrieve({ status: "failure", errorCode: "10051" }, FRESH)).toBe("DECLINED");
  });

  it("treats unknown failures and intermediate states as UNKNOWN while the token is fresh", () => {
    expect(classifyRetrieve({ status: "failure", errorCode: "5000", errorMessage: "System error" }, FRESH)).toBe("UNKNOWN");
    expect(classifyRetrieve({ status: "failure" }, FRESH)).toBe("UNKNOWN");
    expect(classifyRetrieve({ status: "success", paymentStatus: "INIT_THREEDS" }, FRESH)).toBe("UNKNOWN");
  });

  it("gives up on undecided payments after the token lifetime", () => {
    expect(classifyRetrieve({ status: "failure", errorCode: "5000" }, UNDECIDED_GIVE_UP_MS)).toBe("DECLINED");
    expect(classifyRetrieve({ status: "success", paymentStatus: "INIT_THREEDS" }, UNDECIDED_GIVE_UP_MS - 1)).toBe("UNKNOWN");
  });
});

describe("isWebhookSignatureRequired()", () => {
  it("is required only for live iyzico in production", () => {
    expect(isWebhookSignatureRequired({ nodeEnv: "production", mode: "iyzico", live: true })).toBe(true);
    expect(isWebhookSignatureRequired({ nodeEnv: "production", mode: "iyzico", live: false })).toBe(false);
    expect(isWebhookSignatureRequired({ nodeEnv: "production", mode: "fake", live: false })).toBe(false);
    expect(isWebhookSignatureRequired({ nodeEnv: "development", mode: "iyzico", live: true })).toBe(false);
  });
});
