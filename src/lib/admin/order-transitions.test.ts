import { describe, expect, it } from "vitest";
import {
  ORDER_STATUSES,
  allowedNextStatuses,
  canTransition,
  shouldRestock,
  transitionInputSchema,
} from "./order-transitions";

describe("sipariş durum makinesi", () => {
  it("normal akışa izin verir", () => {
    expect(canTransition("PAID", "PREPARING")).toBe(true);
    expect(canTransition("PREPARING", "SHIPPED")).toBe(true);
    expect(canTransition("SHIPPED", "DELIVERED")).toBe(true);
  });
  it("atlamayı ve geri dönüşü reddeder", () => {
    expect(canTransition("PAID", "SHIPPED")).toBe(false);
    expect(canTransition("PAID", "DELIVERED")).toBe(false);
    expect(canTransition("DELIVERED", "PREPARING")).toBe(false);
    expect(canTransition("SHIPPED", "CANCELLED")).toBe(false);
  });
  it("ödeme bekleyen ve iade edilmiş sipariş değiştirilemez", () => {
    expect(allowedNextStatuses("PENDING_PAYMENT")).toEqual([]);
    expect(allowedNextStatuses("REFUNDED")).toEqual([]);
  });
  it("hiçbir durum kendine geçemez", () => {
    for (const status of ORDER_STATUSES) expect(canTransition(status, status)).toBe(false);
  });
  it("iade yalnız iptal / kargolanmış / teslim edilmişten", () => {
    expect(canTransition("CANCELLED", "REFUNDED")).toBe(true);
    expect(canTransition("DELIVERED", "REFUNDED")).toBe(true);
    expect(canTransition("PAID", "REFUNDED")).toBe(false);
    expect(canTransition("PREPARING", "REFUNDED")).toBe(false);
  });
  it("stok yalnız gönderilmemiş siparişin iptalinde geri yazılır", () => {
    expect(shouldRestock("PAID", "CANCELLED")).toBe(true);
    expect(shouldRestock("PREPARING", "CANCELLED")).toBe(true);
    expect(shouldRestock("CANCELLED", "REFUNDED")).toBe(false);
    expect(shouldRestock("DELIVERED", "REFUNDED")).toBe(false);
    expect(shouldRestock("PAID", "PREPARING")).toBe(false);
  });
});

describe("transitionInputSchema", () => {
  it("kargolamada kargo firması ve takip no zorunlu", () => {
    expect(transitionInputSchema.safeParse({ to: "SHIPPED" }).success).toBe(false);
    expect(transitionInputSchema.safeParse({ to: "SHIPPED", carrier: "Yurtiçi", tracking: "" }).success).toBe(false);
    expect(transitionInputSchema.safeParse({ to: "SHIPPED", carrier: "Yurtiçi", tracking: "ab cd" }).success).toBe(false);
    const ok = transitionInputSchema.safeParse({ to: "SHIPPED", carrier: " Yurtiçi ", tracking: "YK-123456" });
    expect(ok.success && ok.data).toEqual({ to: "SHIPPED", carrier: "Yurtiçi", tracking: "YK-123456" });
  });
  it("iptal ve iadede gerekçe notu zorunlu", () => {
    expect(transitionInputSchema.safeParse({ to: "CANCELLED" }).success).toBe(false);
    expect(transitionInputSchema.safeParse({ to: "REFUNDED", note: "  " }).success).toBe(false);
    expect(transitionInputSchema.safeParse({ to: "CANCELLED", note: "Müşteri istedi" }).success).toBe(true);
  });
  it("bilinmeyen hedef durumu reddeder", () => {
    expect(transitionInputSchema.safeParse({ to: "PAID" }).success).toBe(false);
  });
});
