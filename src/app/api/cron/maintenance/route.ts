import { NextResponse } from "next/server";
import { isAuthorizedCron } from "@/lib/cron-auth";
import { runOrderMaintenance } from "@/server/orders-cleanup";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

/**
 * Günlük bakım işi (Vercel Cron → `vercel.json`; VPS'te crontab + curl). Sözleşme:
 *   GET + `Authorization: Bearer <CRON_SECRET>`  →  200 `{ ok: true, cancelledPending, refundAttention }`
 *   Sır yok/yanlış → 401 (`CRON_SECRET` tanımsız ya da < 32 karakterse uç nokta HİÇ yetkilendirmez).
 * İş idempotenttir; yanıt kişisel veri içermez.
 */
export async function GET(request: Request) {
  if (!isAuthorizedCron(request.headers.get("authorization"), process.env.CRON_SECRET)) {
    return NextResponse.json({ ok: false, error: "Yetkisiz" }, { status: 401, headers: NO_STORE });
  }
  try {
    const report = await runOrderMaintenance();
    return NextResponse.json({ ok: true, ...report }, { headers: NO_STORE });
  } catch (error) {
    console.error("[maintenance] başarısız", error instanceof Error ? error.message : "bilinmiyor");
    return NextResponse.json({ ok: false, error: "Bakım işi başarısız" }, { status: 500, headers: NO_STORE });
  }
}
