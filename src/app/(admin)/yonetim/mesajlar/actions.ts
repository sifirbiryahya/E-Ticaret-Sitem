"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isValidId, text } from "@/lib/admin/form-data";
import { setMessageRead } from "@/server/contact";
import { requireAdmin } from "@/server/session";

/** Mesajı okundu / okunmadı işaretle. Dönüş yolu yalnız site içi mesaj listesidir (open redirect yok). */
export async function toggleMessageReadAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = text(formData, "id");
  const back = text(formData, "geri");
  const target = /^\/yonetim\/mesajlar(\?[A-Za-z0-9=&_-]{0,100})?$/.test(back) ? back : "/yonetim/mesajlar";
  if (!isValidId(id)) redirect(target);
  await setMessageRead(id, text(formData, "read") === "1");
  revalidatePath("/yonetim/mesajlar");
  redirect(target);
}
