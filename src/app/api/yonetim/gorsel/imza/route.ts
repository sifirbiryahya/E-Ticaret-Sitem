import { NextResponse } from "next/server";
import { z } from "zod";
import { checkUploadRequest } from "@/lib/admin/image-rules";
import { adminApiGuard, jsonError } from "@/server/admin/api-guard";
import { checkRateLimit, RATE_RULES } from "@/server/rate-limit";
import { createUploadTarget } from "@/server/storage";

const bodySchema = z.object({
  contentType: z.string().max(100),
  size: z.number(),
  folder: z.enum(["products", "collections"]).default("products"),
});

/** 1. adım: yükleme hedefi (R2 ön imzalı URL ya da yerel PUT). Tür/boyut BURADA ve `tamamla`da doğrulanır. */
export async function POST(request: Request) {
  const guard = await adminApiGuard(request);
  if (!guard.ok) return guard.response;

  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return jsonError("İçerik türü application/json olmalı.", 415);
  }
  const limit = await checkRateLimit(RATE_RULES.adminUpload, `u:${guard.userId}`);
  if (!limit.allowed) {
    return jsonError("Çok fazla istek. Biraz bekleyin.", 429, { "Retry-After": String(limit.retryAfterSeconds) });
  }

  const raw: unknown = await request.json().catch(() => null);
  const body = bodySchema.safeParse(raw);
  if (!body.success) return jsonError("Geçersiz istek.", 400);

  const check = checkUploadRequest(body.data.contentType, body.data.size);
  if (!check.ok) return jsonError(check.message, 415);

  const target = createUploadTarget(body.data.folder, check.mime, check.ext);
  if (!target) return jsonError("Görsel depolama yapılandırılmamış (S3_* değişkenleri).", 503);

  return NextResponse.json(target, { headers: { "Cache-Control": "no-store" } });
}
