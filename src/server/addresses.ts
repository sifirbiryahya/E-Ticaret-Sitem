import "server-only";
import type { AddressInput } from "@/lib/validators/address";
import { getDb } from "./db";

/**
 * Adres veri erişimi. IDOR koruması: HER sorgu `userId` ile sınırlıdır — `id` tek başına asla
 * kullanılmaz; başkasının kaydı "bulunamadı" gibi davranır.
 */
export const MAX_ADDRESSES = 10;

export type AddressDto = {
  id: string;
  title: string;
  firstName: string;
  lastName: string;
  line1: string;
  line2: string | null;
  postalCode: string;
  city: string;
  district: string;
  phone: string;
  isDefault: boolean;
};

const select = {
  id: true,
  title: true,
  firstName: true,
  lastName: true,
  line1: true,
  line2: true,
  postalCode: true,
  city: true,
  district: true,
  phone: true,
  isDefault: true,
} as const;

export async function listAddresses(userId: string): Promise<AddressDto[]> {
  return getDb().address.findMany({
    where: { userId },
    select,
    orderBy: [{ isDefault: "desc" }, { id: "asc" }],
  });
}

export async function getAddress(userId: string, id: string): Promise<AddressDto | null> {
  return getDb().address.findFirst({ where: { id, userId }, select });
}

export type AddressResult = { ok: true } | { ok: false; reason: "not-found" | "limit" };

export async function createAddress(userId: string, input: AddressInput): Promise<AddressResult> {
  const db = getDb();
  return db.$transaction(async (tx) => {
    const count = await tx.address.count({ where: { userId } });
    if (count >= MAX_ADDRESSES) return { ok: false, reason: "limit" } as const;
    // İlk adres her zaman varsayılan olur.
    const makeDefault = input.isDefault || count === 0;
    if (makeDefault) await tx.address.updateMany({ where: { userId }, data: { isDefault: false } });
    await tx.address.create({ data: { ...input, isDefault: makeDefault, userId } });
    return { ok: true } as const;
  });
}

export async function updateAddress(userId: string, id: string, input: AddressInput): Promise<AddressResult> {
  const db = getDb();
  return db.$transaction(async (tx) => {
    const existing = await tx.address.findFirst({ where: { id, userId }, select: { isDefault: true } });
    if (!existing) return { ok: false, reason: "not-found" } as const;
    // Varsayılan adres, yerine başkası seçilmeden varsayılanlıktan çıkarılamaz.
    const makeDefault = input.isDefault || existing.isDefault;
    if (makeDefault) await tx.address.updateMany({ where: { userId, NOT: { id } }, data: { isDefault: false } });
    await tx.address.updateMany({ where: { id, userId }, data: { ...input, isDefault: makeDefault } });
    return { ok: true } as const;
  });
}

export async function setDefaultAddress(userId: string, id: string): Promise<AddressResult> {
  const db = getDb();
  return db.$transaction(async (tx) => {
    const existing = await tx.address.findFirst({ where: { id, userId }, select: { id: true } });
    if (!existing) return { ok: false, reason: "not-found" } as const;
    await tx.address.updateMany({ where: { userId }, data: { isDefault: false } });
    await tx.address.updateMany({ where: { id, userId }, data: { isDefault: true } });
    return { ok: true } as const;
  });
}

export async function deleteAddress(userId: string, id: string): Promise<AddressResult> {
  const db = getDb();
  return db.$transaction(async (tx) => {
    const existing = await tx.address.findFirst({ where: { id, userId }, select: { isDefault: true } });
    if (!existing) return { ok: false, reason: "not-found" } as const;
    await tx.address.deleteMany({ where: { id, userId } });
    if (existing.isDefault) {
      const next = await tx.address.findFirst({ where: { userId }, select: { id: true }, orderBy: { id: "asc" } });
      if (next) await tx.address.updateMany({ where: { id: next.id, userId }, data: { isDefault: true } });
    }
    return { ok: true } as const;
  });
}
