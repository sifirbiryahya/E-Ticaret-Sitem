"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createProductFormSchema } from "@/lib/admin/product-schema";
import { type FormState } from "@/lib/form-state";
import { fieldErrors } from "@/lib/validators/auth";
import { saveProduct, setProductStatus } from "@/server/admin/products";
import { revalidateStorefront } from "@/server/revalidate";
import { requireAdmin } from "@/server/session";
import { allowedImageBases } from "@/server/storage";

const PAYLOAD_MAX = 300_000;
const idSchema = z.string().trim().min(1).max(40);

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

/**
 * Ürün oluştur/güncelle. Form tüm durumu tek JSON (`payload`) olarak yollar; BURADA zod ile yeniden doğrulanır
 * (fiyat TL→kuruş, görsel adres allow-list, alt metin zorunluluğu). Yetki: her çağrıda `requireAdmin()`.
 */
export async function saveProductAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const session = await requireAdmin();
  const rawId = text(formData, "id");
  const id = rawId === "" ? null : idSchema.safeParse(rawId).data ?? null;
  if (rawId !== "" && id === null) return { errors: { _: "Geçersiz ürün." } };

  const payload = text(formData, "payload");
  if (payload.length === 0 || payload.length > PAYLOAD_MAX) return { errors: { _: "Form verisi geçersiz." } };
  let raw: unknown;
  try {
    raw = JSON.parse(payload);
  } catch {
    return { errors: { _: "Form verisi okunamadı." } };
  }

  const parsed = createProductFormSchema(allowedImageBases()).safeParse(raw);
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };

  let result;
  try {
    result = await saveProduct(session.user.id, id, parsed.data);
  } catch (error) {
    console.error("[admin] ürün kaydedilemedi", error instanceof Error ? error.message : "bilinmiyor");
    return { errors: { _: "Kayıt tamamlanamadı. Lütfen tekrar deneyin." } };
  }
  if (!result.ok) return { errors: result.errors };

  revalidatePath("/yonetim/urunler");
  revalidatePath("/yonetim");
  revalidateStorefront();
  redirect(`/yonetim/urunler/${result.id}?kaydedildi=1`);
}

/** Dönüş yolu yalnız yönetim ürün listesi olabilir (open redirect yok); filtre/sayfa korunur. */
function backTarget(raw: string): string {
  return /^\/yonetim\/urunler(\?[A-Za-z0-9=&_%.-]{0,300})?$/.test(raw) ? raw : "/yonetim/urunler";
}

const statusSchema = z.object({ id: idSchema, status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]) });

/** Listeden hızlı durum değişimi. Başarısızlıkta sabit bir hata kodu ile listeye döner (içerik sızdırılmaz). */
export async function setProductStatusAction(formData: FormData): Promise<void> {
  const session = await requireAdmin();
  const back = backTarget(text(formData, "geri"));
  const withError = (code: string) => (back.includes("?") ? `${back}&hata=${code}` : `${back}?hata=${code}`);
  const parsed = statusSchema.safeParse({ id: text(formData, "id"), status: text(formData, "status") });
  if (!parsed.success) redirect(withError("gecersiz"));
  const result = await setProductStatus(session.user.id, parsed.data.id, parsed.data.status);
  if (!result.ok) redirect(withError("yayin-sarti"));
  revalidatePath("/yonetim/urunler");
  revalidatePath("/yonetim");
  revalidateStorefront();
  redirect(back);
}
