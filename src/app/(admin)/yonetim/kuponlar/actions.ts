"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { couponFormSchema } from "@/lib/admin/coupon-schema";
import { checked, isValidId, readId, text } from "@/lib/admin/form-data";
import { type FormState } from "@/lib/form-state";
import { fieldErrors } from "@/lib/validators/auth";
import { deleteCoupon, saveCoupon } from "@/server/admin/coupons";
import { requireAdmin } from "@/server/session";

export async function saveCouponAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const session = await requireAdmin();
  const id = readId(formData);
  if (id === undefined) return { errors: { _: "Geçersiz kupon." } };

  const raw = {
    code: text(formData, "code"),
    type: text(formData, "type"),
    value: text(formData, "value"),
    minSubtotal: text(formData, "minSubtotal"),
    usageLimit: text(formData, "usageLimit"),
    startsAt: text(formData, "startsAt"),
    endsAt: text(formData, "endsAt"),
    isActive: checked(formData, "isActive"),
  };
  const values = { ...raw, isActive: raw.isActive ? "on" : "" };
  const parsed = couponFormSchema.safeParse(raw);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };

  let result;
  try {
    result = await saveCoupon(session.user.id, id, parsed.data);
  } catch (error) {
    console.error("[admin] kupon kaydedilemedi", error instanceof Error ? error.message : "bilinmiyor");
    return { errors: { _: "Kayıt tamamlanamadı. Lütfen tekrar deneyin." }, values };
  }
  if (!result.ok) return { errors: result.errors, values };

  revalidatePath("/yonetim/kuponlar");
  redirect("/yonetim/kuponlar?kaydedildi=1");
}

export async function deleteCouponAction(formData: FormData): Promise<void> {
  const session = await requireAdmin();
  const id = text(formData, "id");
  if (!isValidId(id)) redirect("/yonetim/kuponlar?hata=gecersiz");
  const result = await deleteCoupon(session.user.id, id);
  if (!result.ok) redirect("/yonetim/kuponlar?hata=kullanilmis");
  revalidatePath("/yonetim/kuponlar");
  redirect("/yonetim/kuponlar?silindi=1");
}
