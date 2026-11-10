import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { diffFields } from "@/lib/admin/audit-diff";
import type { CouponData } from "@/lib/admin/coupon-schema";
import { writeAudit } from "../audit";
import { getDb } from "../db";

/** Yönetim kupon CRUD. Çağıran `requireAdmin()` yapmış olmalı. Tutarlar kuruş. */

export async function listAdminCoupons() {
  return getDb().discountCode.findMany({
    orderBy: [{ isActive: "desc" }, { code: "asc" }],
    select: {
      id: true,
      code: true,
      type: true,
      value: true,
      minSubtotalMinor: true,
      usageLimit: true,
      usedCount: true,
      startsAt: true,
      endsAt: true,
      isActive: true,
    },
  });
}

export async function getAdminCoupon(id: string) {
  return getDb().discountCode.findUnique({
    where: { id },
    select: {
      id: true,
      code: true,
      type: true,
      value: true,
      minSubtotalMinor: true,
      usageLimit: true,
      usedCount: true,
      startsAt: true,
      endsAt: true,
      isActive: true,
    },
  });
}

export type SaveCouponResult = { ok: true; id: string } | { ok: false; errors: Record<string, string> };

export async function saveCoupon(actorId: string, id: string | null, data: CouponData): Promise<SaveCouponResult> {
  try {
    return await getDb().$transaction(async (tx): Promise<SaveCouponResult> => {
      // Kod büyük/küçük harf duyarsız benzersiz (vitrin araması duyarsız).
      const clash = await tx.discountCode.findFirst({
        where: { code: { equals: data.code, mode: "insensitive" }, ...(id ? { id: { not: id } } : {}) },
        select: { id: true },
      });
      if (clash) return { ok: false, errors: { code: "Bu kupon kodu zaten var." } };

      const fields = {
        code: data.code,
        type: data.type,
        value: data.value,
        minSubtotalMinor: data.minSubtotalMinor,
        usageLimit: data.usageLimit,
        startsAt: data.startsAt,
        endsAt: data.endsAt,
        isActive: data.isActive,
      } satisfies Prisma.DiscountCodeUncheckedCreateInput;

      if (!id) {
        const created = await tx.discountCode.create({ data: fields, select: { id: true } });
        await writeAudit(tx, {
          actorId,
          action: "coupon.create",
          entity: "DiscountCode",
          entityId: created.id,
          diff: { created: { code: data.code, type: data.type, value: data.value } },
        });
        return { ok: true, id: created.id };
      }

      const existing = await tx.discountCode.findUnique({ where: { id } });
      if (!existing) return { ok: false, errors: { _: "Kupon bulunamadı." } };
      // Sipariş kayıtları ve sayaç kodla eşleşir: kullanılmış kuponun kodu değişmez.
      if (existing.usedCount > 0 && existing.code !== data.code) {
        return { ok: false, errors: { code: "Kullanılmış kuponun kodu değiştirilemez; yeni kupon oluşturun." } };
      }
      if (data.usageLimit !== null && data.usageLimit < existing.usedCount) {
        return { ok: false, errors: { usageLimit: `Limit, şimdiye kadarki kullanımdan (${existing.usedCount}) düşük olamaz.` } };
      }
      await tx.discountCode.update({ where: { id }, data: fields });
      await writeAudit(tx, {
        actorId,
        action: "coupon.update",
        entity: "DiscountCode",
        entityId: id,
        diff: diffFields(
          {
            code: existing.code,
            type: existing.type,
            value: existing.value,
            minSubtotalMinor: existing.minSubtotalMinor,
            usageLimit: existing.usageLimit,
            startsAt: existing.startsAt,
            endsAt: existing.endsAt,
            isActive: existing.isActive,
          },
          fields,
        ),
      });
      return { ok: true, id };
    });
  } catch (error) {
    if (typeof error === "object" && error !== null && (error as { code?: unknown }).code === "P2002") {
      return { ok: false, errors: { code: "Bu kupon kodu zaten var." } };
    }
    throw error;
  }
}

export type DeleteCouponResult = { ok: true } | { ok: false; message: string };

/** Yalnız hiç kullanılmamış kupon silinir; aksi halde pasifleştirilmesi önerilir. */
export async function deleteCoupon(actorId: string, id: string): Promise<DeleteCouponResult> {
  return getDb().$transaction(async (tx): Promise<DeleteCouponResult> => {
    const coupon = await tx.discountCode.findUnique({ where: { id }, select: { code: true, usedCount: true } });
    if (!coupon) return { ok: false, message: "Kupon bulunamadı." };
    const orders = await tx.order.count({ where: { discountCode: coupon.code } });
    if (coupon.usedCount > 0 || orders > 0) {
      return { ok: false, message: "Kullanılmış kupon silinemez; pasife alın." };
    }
    await tx.discountCode.delete({ where: { id } });
    await writeAudit(tx, {
      actorId,
      action: "coupon.delete",
      entity: "DiscountCode",
      entityId: id,
      diff: { deleted: { code: coupon.code } },
    });
    return { ok: true };
  });
}
