import { describe, expect, it } from "vitest";
import {
  PENDING_REFUND_STALE_MS,
  aggregateStockNeeds,
  failureKindFor,
  failureMessage,
  isJustPaid,
  outcomeFromStoredPayment,
  shouldRetryRefund,
  type StoredPayment,
} from "./order-payment";

describe("aggregateStockNeeds()", () => {
  it("merges the same variant (normal + upsell lines) and sorts by id", () => {
    expect(
      aggregateStockNeeds([
        { variantId: "vb", qty: 1 },
        { variantId: "va", qty: 2 },
        { variantId: "vb", qty: 3 },
      ]),
    ).toEqual([
      { variantId: "va", qty: 2 },
      { variantId: "vb", qty: 4 },
    ]);
  });

  it("rejects non-positive or fractional quantities", () => {
    expect(() => aggregateStockNeeds([{ variantId: "v", qty: 0 }])).toThrow(RangeError);
    expect(() => aggregateStockNeeds([{ variantId: "v", qty: 1.5 }])).toThrow(RangeError);
  });

  it("returns an empty list for no items", () => {
    expect(aggregateStockNeeds([])).toEqual([]);
  });
});

describe("failureKindFor()", () => {
  it("splits gateway failures from verification failures", () => {
    expect(failureKindFor("PAYMENT_FAILED")).toBe("PAYMENT");
    for (const reason of ["AMOUNT_MISMATCH", "CONVERSATION_MISMATCH", "FRAUD_STATUS", "TOKEN_MISMATCH"] as const) {
      expect(failureKindFor(reason)).toBe("VERIFY");
    }
  });
});

describe("failureMessage()", () => {
  it("shows the gateway message for card failures", () => {
    expect(failureMessage({ failure: "PAYMENT", refundStatus: "NONE", gatewayMessage: "Yetersiz bakiye" })).toBe(
      "Ödemeniz tamamlanamadı: Yetersiz bakiye",
    );
    expect(failureMessage({ failure: "PAYMENT", refundStatus: "NONE" })).toMatch(/çekim yapılmadı/);
  });

  it("explains the refund state for stock and verification failures", () => {
    expect(failureMessage({ failure: "STOCK", refundStatus: "REFUNDED" })).toMatch(/tükendi.*iade edildi/);
    expect(failureMessage({ failure: "STOCK", refundStatus: "REFUND_FAILED" })).toMatch(/otomatik tamamlanamadı/);
    expect(failureMessage({ failure: "VERIFY", refundStatus: "REFUNDED" })).toMatch(/doğrulanamadığı/);
  });
});

const stored = (patch: Partial<StoredPayment>): StoredPayment => ({
  status: "INIT",
  errorCode: null,
  errorMessage: null,
  refundStatus: null,
  ...patch,
});

describe("outcomeFromStoredPayment() (idempotent replay)", () => {
  it("returns null while the payment is undecided", () => {
    expect(outcomeFromStoredPayment("TR-1", stored({}))).toBeNull();
  });

  it("replays success as already paid", () => {
    expect(outcomeFromStoredPayment("TR-1", stored({ status: "SUCCESS" }))).toEqual({
      kind: "paid",
      orderNumber: "TR-1",
      alreadyPaid: true,
    });
  });

  it("replays a stock failure with its refund state", () => {
    expect(outcomeFromStoredPayment("TR-1", stored({ status: "STOCK_FAILED", refundStatus: "REFUNDED" }))).toMatchObject({
      kind: "failed",
      failure: "STOCK",
      refundStatus: "REFUNDED",
    });
  });

  it("distinguishes a card failure from a verification failure", () => {
    expect(
      outcomeFromStoredPayment("TR-1", stored({ status: "FAILURE", errorCode: "10051", errorMessage: "Yetersiz bakiye" })),
    ).toMatchObject({ kind: "failed", failure: "PAYMENT", message: expect.stringContaining("Yetersiz bakiye") });
    const verify = outcomeFromStoredPayment(
      "TR-1",
      stored({ status: "FAILURE", errorCode: "VERIFY_AMOUNT_MISMATCH", errorMessage: "x", refundStatus: "REFUND_FAILED" }),
    );
    expect(verify).toMatchObject({ kind: "failed", failure: "VERIFY", refundStatus: "REFUND_FAILED" });
    expect(verify && verify.kind === "failed" && verify.message).not.toContain("x ");
  });
});

describe("isJustPaid", () => {
  const now = Date.parse("2026-11-10T12:00:00Z");
  it("is true only for a PAID order paid within the window", () => {
    expect(isJustPaid("PAID", new Date(now - 60_000), now)).toBe(true);
    expect(isJustPaid("PAID", new Date(now - 16 * 60_000), now)).toBe(false);
    expect(isJustPaid("PREPARING", new Date(now - 60_000), now)).toBe(false);
    expect(isJustPaid("PAID", null, now)).toBe(false);
    expect(isJustPaid("PAID", new Date(now + 60_000), now)).toBe(false);
  });
});

describe("coupon limit and pending refund", () => {
  it("replays a coupon-limit failure with its own message", () => {
    const outcome = outcomeFromStoredPayment(
      "TR-1",
      stored({ status: "FAILURE", errorCode: "COUPON_LIMIT", errorMessage: "x", refundStatus: "REFUNDED" }),
    );
    expect(outcome).toMatchObject({ kind: "failed", failure: "COUPON", refundStatus: "REFUNDED" });
    expect(outcome && outcome.kind === "failed" && outcome.message).toMatch(/Kupon kullanım limiti doldu/);
  });

  it("explains a pending refund", () => {
    expect(failureMessage({ failure: "STOCK", refundStatus: "PENDING_REFUND" })).toMatch(/iadesi başlatıldı/);
    expect(outcomeFromStoredPayment("TR-1", stored({ status: "STOCK_FAILED", refundStatus: "PENDING_REFUND" }))).toMatchObject({
      refundStatus: "PENDING_REFUND",
    });
  });
});

describe("shouldRetryRefund()", () => {
  const NOW = new Date("2026-11-10T12:00:00Z");
  const base = { status: "STOCK_FAILED", refundStatus: "REFUND_FAILED", paymentId: "p1", updatedAt: NOW };

  it("retries failed refunds immediately", () => {
    expect(shouldRetryRefund(base, NOW)).toBe(true);
    expect(shouldRetryRefund({ ...base, status: "FAILURE" }, NOW)).toBe(true);
  });

  it("retries a pending refund only when it is stale", () => {
    const pending = { ...base, refundStatus: "PENDING_REFUND" };
    expect(shouldRetryRefund(pending, NOW)).toBe(false);
    expect(shouldRetryRefund({ ...pending, updatedAt: new Date(NOW.getTime() - PENDING_REFUND_STALE_MS) }, NOW)).toBe(true);
  });

  it("never retries settled, undecided, paid or id-less payments", () => {
    expect(shouldRetryRefund({ ...base, refundStatus: "REFUNDED" }, NOW)).toBe(false);
    expect(shouldRetryRefund({ ...base, refundStatus: "NONE" }, NOW)).toBe(false);
    expect(shouldRetryRefund({ ...base, refundStatus: null }, NOW)).toBe(false);
    expect(shouldRetryRefund({ ...base, status: "INIT" }, NOW)).toBe(false);
    expect(shouldRetryRefund({ ...base, status: "SUCCESS" }, NOW)).toBe(false);
    expect(shouldRetryRefund({ ...base, paymentId: null }, NOW)).toBe(false);
  });
});
