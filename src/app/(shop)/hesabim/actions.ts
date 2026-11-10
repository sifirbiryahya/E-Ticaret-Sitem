"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth";
import type { FormState } from "@/lib/form-state";
import { locationErrors } from "@/lib/locations";
import { addressSchema, idSchema, profileSchema } from "@/lib/validators/address";
import { changePasswordSchema, fieldErrors } from "@/lib/validators/auth";
import {
  MAX_ADDRESSES,
  createAddress,
  deleteAddress,
  setDefaultAddress,
  updateAddress,
} from "@/server/addresses";
import { getDb } from "@/server/db";
import { requireUser } from "@/server/session";

/**
 * Hesap action'ları. Her biri: (1) `requireUser()` ile oturum, (2) zod ile doğrulama,
 * (3) veri erişiminde `session.user.id` ile sınırlama (IDOR). İstemciden gelen `userId` KULLANILMAZ.
 */

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function saveAddressAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const session = await requireUser("/hesabim/adreslerim");

  const idRaw = text(formData, "id");
  const id = idRaw ? idSchema.safeParse(idRaw) : null;
  if (id && !id.success) return { errors: { _: "Adres bulunamadı" } };

  const raw = {
    title: text(formData, "title"),
    firstName: text(formData, "firstName"),
    lastName: text(formData, "lastName"),
    line1: text(formData, "line1"),
    line2: text(formData, "line2"),
    postalCode: text(formData, "postalCode"),
    city: text(formData, "city"),
    district: text(formData, "district"),
    phone: text(formData, "phone"),
  };
  const isDefault = formData.get("isDefault") === "on";
  const parsed = addressSchema.safeParse({ ...raw, isDefault });
  if (!parsed.success) {
    return { errors: fieldErrors(parsed.error), values: { ...raw, isDefault: isDefault ? "on" : "" } };
  }

  // İl/ilçe yerleşik veri setiyle eşleşmeli (ödemede kayıtlı adres doğrulanabilsin). Şema serbest metin kalır.
  const locationIssue = locationErrors(parsed.data.city, parsed.data.district);
  if (locationIssue) {
    return { errors: locationIssue, values: { ...raw, isDefault: isDefault ? "on" : "" } };
  }

  const result = id?.success
    ? await updateAddress(session.user.id, id.data, parsed.data)
    : await createAddress(session.user.id, parsed.data);

  if (!result.ok) {
    return {
      errors: {
        _: result.reason === "limit" ? `En fazla ${MAX_ADDRESSES} adres kaydedebilirsiniz` : "Adres bulunamadı",
      },
    };
  }
  revalidatePath("/hesabim/adreslerim");
  redirect("/hesabim/adreslerim");
}

export async function deleteAddressAction(formData: FormData): Promise<void> {
  const session = await requireUser("/hesabim/adreslerim");
  const id = idSchema.safeParse(text(formData, "id"));
  if (id.success) await deleteAddress(session.user.id, id.data);
  revalidatePath("/hesabim/adreslerim");
}

export async function setDefaultAddressAction(formData: FormData): Promise<void> {
  const session = await requireUser("/hesabim/adreslerim");
  const id = idSchema.safeParse(text(formData, "id"));
  if (id.success) await setDefaultAddress(session.user.id, id.data);
  revalidatePath("/hesabim/adreslerim");
}

export async function updateProfileAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const session = await requireUser("/hesabim/profil");
  const raw = { name: text(formData, "name"), phone: text(formData, "phone") };
  const parsed = profileSchema.safeParse(raw);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values: raw };

  await getDb().user.update({
    where: { id: session.user.id },
    data: { name: parsed.data.name, phone: parsed.data.phone },
  });
  revalidatePath("/hesabim", "layout");
  return { ok: true, message: "Profiliniz güncellendi", values: raw };
}

export async function changePasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser("/hesabim/profil");
  const parsed = changePasswordSchema.safeParse({
    currentPassword: text(formData, "currentPassword"),
    password: text(formData, "password"),
    passwordConfirm: text(formData, "passwordConfirm"),
  });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };

  try {
    await getAuth().api.changePassword({
      headers: await headers(),
      body: {
        currentPassword: parsed.data.currentPassword,
        newPassword: parsed.data.password,
        revokeOtherSessions: true,
      },
    });
  } catch {
    // Neden ne olursa olsun jenerik (mevcut şifre yanlış / oran sınırı…).
    return { errors: { currentPassword: "Mevcut şifre hatalı ya da işlem şu an yapılamıyor" } };
  }
  return { ok: true, message: "Şifreniz güncellendi" };
}

export async function signOutAction(): Promise<void> {
  try {
    await getAuth().api.signOut({ headers: await headers() });
  } catch {
    // Oturum zaten yoksa sorun değil.
  }
  redirect("/");
}
