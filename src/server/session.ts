import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { getAuth } from "@/lib/auth";
import { isAdminRole } from "@/lib/admin/roles";

/** İstek başına tek DB sorgusu (`cache`). Oturum yoksa `null`. */
export const getSession = cache(async () => {
  // `headers()` ÖNCE: sayfayı build'de dinamik işaretler (env yoksa prerender çökmesin).
  const requestHeaders = await headers();
  return getAuth().api.getSession({ headers: requestHeaders });
});

/**
 * Asıl yetki kontrolü BURADA (proxy yalnız hafif ön kontrol). Oturum yoksa girişe yönlendirir;
 * `next` yalnız site içi yoldur (`safeNextPath` giriş sayfasında yeniden doğrular).
 */
export async function requireUser(next = "/hesabim") {
  const session = await getSession();
  if (!session) redirect(`/giris?next=${encodeURIComponent(next)}`);
  return session;
}

/** Yönetici olmayan için 404 (yönetim alanının varlığı sızdırılmaz). */
export async function requireAdmin() {
  const session = await getSession();
  if (!session) redirect("/giris?next=%2Fyonetim");
  if (!isAdminRole(session.user.role)) notFound();
  return session;
}

/** Route handler için: yönlendirme/404 yok; yönetici değilse `null` (çağıran 401/403 döner). */
export async function getAdminSession() {
  const session = await getSession();
  return session && isAdminRole(session.user.role) ? session : null;
}
