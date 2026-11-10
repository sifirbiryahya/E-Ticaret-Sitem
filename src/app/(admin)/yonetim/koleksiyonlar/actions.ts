"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createCollectionFormSchema } from "@/lib/admin/catalog-schema";
import { checked, intOrZero, readId, text } from "@/lib/admin/form-data";
import { type FormState } from "@/lib/form-state";
import { fieldErrors } from "@/lib/validators/auth";
import { saveCollection } from "@/server/admin/catalog";
import { revalidateStorefront } from "@/server/revalidate";
import { requireAdmin } from "@/server/session";
import { allowedImageBases } from "@/server/storage";

export async function saveCollectionAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const session = await requireAdmin();
  const id = readId(formData);
  if (id === undefined) return { errors: { _: "Geçersiz koleksiyon." } };

  const raw = {
    name: text(formData, "name"),
    slug: text(formData, "slug"),
    accentHex: text(formData, "accentHex"),
    parentId: text(formData, "parentId"),
    sortOrder: intOrZero(formData, "sortOrder"),
    isActive: checked(formData, "isActive"),
    tileImage: text(formData, "tileImage"),
    wordmark: text(formData, "wordmark"),
  };
  const values = {
    ...raw,
    sortOrder: text(formData, "sortOrder"),
    isActive: raw.isActive ? "on" : "",
  };
  const parsed = createCollectionFormSchema(allowedImageBases()).safeParse(raw);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };

  let result;
  try {
    result = await saveCollection(session.user.id, id, parsed.data);
  } catch (error) {
    console.error("[admin] koleksiyon kaydedilemedi", error instanceof Error ? error.message : "bilinmiyor");
    return { errors: { _: "Kayıt tamamlanamadı. Lütfen tekrar deneyin." }, values };
  }
  if (!result.ok) return { errors: result.errors, values };

  revalidatePath("/yonetim/koleksiyonlar");
  revalidateStorefront();
  redirect("/yonetim/koleksiyonlar?kaydedildi=1");
}
