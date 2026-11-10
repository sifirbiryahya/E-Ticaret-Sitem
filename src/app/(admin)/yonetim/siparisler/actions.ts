"use server";

import { revalidatePath } from "next/cache";
import { transitionInputSchema } from "@/lib/admin/order-transitions";
import { type FormState } from "@/lib/form-state";
import { ORDER_NUMBER_PATTERN } from "@/lib/order-access";
import { fieldErrors } from "@/lib/validators/auth";
import { transitionOrder } from "@/server/admin/orders";
import { revalidateStorefront } from "@/server/revalidate";
import { requireAdmin } from "@/server/session";

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

/** Sipariş durumunu ilerletir. Yetki, doğrulama ve yarış koruması servis katmanında (`transitionOrder`). */
export async function transitionOrderAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const session = await requireAdmin();
  const number = text(formData, "number");
  const values = {
    to: text(formData, "to"),
    carrier: text(formData, "carrier"),
    tracking: text(formData, "tracking"),
    note: text(formData, "note"),
  };
  if (!ORDER_NUMBER_PATTERN.test(number)) return { errors: { _: "Geçersiz sipariş numarası." }, values };

  const parsed = transitionInputSchema.safeParse(values);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };

  try {
    const result = await transitionOrder(session.user.id, number, parsed.data);
    if (!result.ok) return { errors: { _: result.message }, values };
  } catch (error) {
    console.error("[admin] sipariş durumu güncellenemedi", error instanceof Error ? error.message : "bilinmiyor");
    return { errors: { _: "İşlem tamamlanamadı. Lütfen tekrar deneyin." }, values };
  }

  revalidatePath("/yonetim/siparisler");
  revalidatePath(`/yonetim/siparisler/${number}`);
  revalidatePath("/yonetim");
  // İptal stoğu geri yazar → vitrindeki "Tükendi" durumu da değişebilir.
  if (parsed.data.to === "CANCELLED") revalidateStorefront();
  return { ok: true, message: "Sipariş durumu güncellendi." };
}
