import "server-only";
import { revalidatePath } from "next/cache";

/**
 * Yönetim yazımından sonra vitrin önbelleğini tazeler (ana sayfa ISR 300 sn; diğer sayfalar dinamik ama
 * Next yönlendirici/veri önbelleği için de geçersiz kılınır). Tek yerde: tag adı kararı değişirse burası değişir.
 */
export function revalidateStorefront(): void {
  revalidatePath("/", "layout");
}
