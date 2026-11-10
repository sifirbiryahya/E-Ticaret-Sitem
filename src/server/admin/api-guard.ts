import "server-only";
import { NextResponse } from "next/server";
import { isAdminRole } from "@/lib/admin/roles";
import { getSession } from "../session";

export function jsonError(message: string, status: number, headers?: Record<string, string>) {
  return NextResponse.json({ error: message }, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

/**
 * Yönetim API'leri için ortak koruma: aynı kaynak (Origin) + oturum (401) + yönetici rolü (403).
 * Tanımlı `Origin` başlığı farklı bir sitedense reddedilir (çerez SameSite=Lax zaten çapraz POST/PUT'u keser;
 * bu ikinci katmandır).
 */
export async function adminApiGuard(
  request: Request,
): Promise<{ ok: true; userId: string } | { ok: false; response: NextResponse }> {
  const origin = request.headers.get("origin");
  if (origin) {
    let sameOrigin = false;
    try {
      sameOrigin = new URL(origin).host === new URL(request.url).host;
    } catch {
      sameOrigin = false;
    }
    if (!sameOrigin) return { ok: false, response: jsonError("İstek reddedildi.", 403) };
  }
  const session = await getSession();
  if (!session) return { ok: false, response: jsonError("Oturum gerekli.", 401) };
  if (!isAdminRole(session.user.role)) return { ok: false, response: jsonError("Yetkiniz yok.", 403) };
  return { ok: true, userId: session.user.id };
}
