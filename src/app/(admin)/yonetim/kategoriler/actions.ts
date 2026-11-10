"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { categoryFormSchema } from "@/lib/admin/catalog-schema";
import { intOrZero, readId, text } from "@/lib/admin/form-data";
import { type FormState } from "@/lib/form-state";
import { fieldErrors } from "@/lib/validators/auth";
import { saveCategory } from "@/server/admin/catalog";
import { revalidateStorefront } from "@/server/revalidate";
import { requireAdmin } from "@/server/session";

export async function saveCategoryAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const session = await requireAdmin();
  const id = readId(formData);
  if (id === undefined) return { errors: { _: "Geçersiz kategori." } };

  const raw = {
    name: text(formData, "name"),
    slug: text(formData, "slug"),
    parentId: text(formData, "parentId"),
    layout: text(formData, "layout"),
    imageAspect: text(formData, "imageAspect"),
    sortOrder: intOrZero(formData, "sortOrder"),
  };
  const values = { ...raw, sortOrder: text(formData, "sortOrder") };
  const parsed = categoryFormSchema.safeParse(raw);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };

  let result;
  try {
    result = await saveCategory(session.user.id, id, parsed.data);
  } catch (error) {
    console.error("[admin] kategori kaydedilemedi", error instanceof Error ? error.message : "bilinmiyor");
    return { errors: { _: "Kayıt tamamlanamadı. Lütfen tekrar deneyin." }, values };
  }
  if (!result.ok) return { errors: result.errors, values };

  revalidatePath("/yonetim/kategoriler");
  revalidateStorefront();
  redirect("/yonetim/kategoriler?kaydedildi=1");
}
