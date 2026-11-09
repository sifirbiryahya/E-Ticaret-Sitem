import { NextResponse } from "next/server";
import { z } from "zod";
import { isMailCaptureEnabled, peekLastMail } from "@/server/mailer";

export const dynamic = "force-dynamic";

/** YALNIZ geliştirme/e2e: son e-postayı döner. Production'da (E2E_TEST_MODE yokken) 404. */
export function GET(request: Request) {
  if (!isMailCaptureEnabled()) return new NextResponse(null, { status: 404 });
  const to = z.email().safeParse(new URL(request.url).searchParams.get("to"));
  if (!to.success) return NextResponse.json({ error: "to gerekli" }, { status: 400 });
  const mail = peekLastMail(to.data);
  if (!mail) return NextResponse.json({ error: "yok" }, { status: 404 });
  const link = /https?:\/\/\S+/.exec(mail.text)?.[0] ?? null;
  return NextResponse.json({ subject: mail.subject, link }, { headers: { "Cache-Control": "no-store" } });
}
