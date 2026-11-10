"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { isValidId, text } from "@/lib/admin/form-data";
import { setReviewStatus } from "@/server/admin/reviews";
import { revalidateStorefront } from "@/server/revalidate";
import { requireAdmin } from "@/server/session";

const schema = z.object({ status: z.enum(["PENDING", "APPROVED", "REJECTED"]) });

/** Yorumu onayla / reddet / beklemeye al; ürün puan özeti aynı transaction'da yenilenir. */
export async function moderateReviewAction(formData: FormData): Promise<void> {
  const session = await requireAdmin();
  const id = text(formData, "id");
  const status = schema.safeParse({ status: text(formData, "status") });
  const back = text(formData, "geri");
  // Dönüş yolu yalnız site içi yönetim listesi olabilir (open redirect yok).
  const target = /^\/yonetim\/yorumlar(\?[A-Za-z0-9=&_-]{0,100})?$/.test(back) ? back : "/yonetim/yorumlar";
  if (!isValidId(id) || !status.success) redirect(target);
  await setReviewStatus(session.user.id, id, status.data.status);
  revalidatePath("/yonetim/yorumlar");
  revalidatePath("/yonetim");
  revalidateStorefront();
  redirect(target);
}
