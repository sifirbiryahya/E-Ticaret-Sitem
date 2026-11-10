import { z } from "zod";
import { parseTlInput } from "@/lib/money";
import { parseIstanbulLocal } from "./format";

/**
 * Kupon formu doğrulaması (saf, testli). Kod BÜYÜK HARF saklanır (vitrin araması büyük/küçük harf duyarsız).
 * PERCENT: 1–100 tam sayı · FIXED: TL girilir → kuruş. Tarihler Türkiye saati (UTC+3) kabul edilir.
 */
export const COUPON_CODE = /^[A-Z0-9_-]{3,32}$/;

export const couponFormSchema = z
  .object({
    code: z
      .string()
      .trim()
      .transform((value) => value.toLocaleUpperCase("en-US"))
      .refine((value) => COUPON_CODE.test(value), "Kod 3–32 karakter; harf, rakam, tire, alt çizgi."),
    type: z.enum(["PERCENT", "FIXED"], { error: "Tür seçin." }),
    value: z.string().trim().min(1, "Değer gerekli."),
    minSubtotal: z.string().trim(),
    usageLimit: z.string().trim(),
    startsAt: z.string().trim(),
    endsAt: z.string().trim(),
    isActive: z.boolean(),
  })
  .transform((data, ctx) => {
    let value = 0;
    if (data.type === "PERCENT") {
      if (!/^\d{1,3}$/.test(data.value) || Number(data.value) < 1 || Number(data.value) > 100) {
        ctx.addIssue({ code: "custom", path: ["value"], message: "Yüzde 1–100 arasında tam sayı olmalı." });
      } else {
        value = Number(data.value);
      }
    } else {
      const minor = parseTlInput(data.value);
      if (minor === null) ctx.addIssue({ code: "custom", path: ["value"], message: "Geçerli bir tutar girin (ör. 100)." });
      else value = minor;
    }

    let minSubtotalMinor = 0;
    if (data.minSubtotal !== "") {
      const minor = parseTlInput(data.minSubtotal);
      if (minor === null) ctx.addIssue({ code: "custom", path: ["minSubtotal"], message: "Geçerli bir tutar girin." });
      else minSubtotalMinor = minor;
    }
    if (data.type === "FIXED" && minSubtotalMinor > 0 && value > minSubtotalMinor) {
      ctx.addIssue({ code: "custom", path: ["value"], message: "İndirim, asgari sepet tutarından büyük olamaz." });
    }

    let usageLimit: number | null = null;
    if (data.usageLimit !== "") {
      if (!/^\d{1,7}$/.test(data.usageLimit) || Number(data.usageLimit) < 1) {
        ctx.addIssue({ code: "custom", path: ["usageLimit"], message: "Kullanım limiti 1 veya üzeri tam sayı olmalı." });
      } else {
        usageLimit = Number(data.usageLimit);
      }
    }

    const startsAt = data.startsAt === "" ? null : parseIstanbulLocal(data.startsAt);
    const endsAt = data.endsAt === "" ? null : parseIstanbulLocal(data.endsAt);
    if (data.startsAt !== "" && !startsAt) ctx.addIssue({ code: "custom", path: ["startsAt"], message: "Geçersiz tarih." });
    if (data.endsAt !== "" && !endsAt) ctx.addIssue({ code: "custom", path: ["endsAt"], message: "Geçersiz tarih." });
    if (startsAt && endsAt && endsAt <= startsAt) {
      ctx.addIssue({ code: "custom", path: ["endsAt"], message: "Bitiş, başlangıçtan sonra olmalı." });
    }

    return {
      code: data.code,
      type: data.type,
      value,
      minSubtotalMinor,
      usageLimit,
      startsAt,
      endsAt,
      isActive: data.isActive,
    };
  });

export type CouponFormInput = z.input<typeof couponFormSchema>;
export type CouponData = z.output<typeof couponFormSchema>;
