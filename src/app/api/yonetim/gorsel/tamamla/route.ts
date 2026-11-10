import { NextResponse } from "next/server";
import { z } from "zod";
import { IMAGE_MAX_PIXELS, extOfKey, inspectImage, isValidImageKey } from "@/lib/admin/image-rules";
import { getStorageEnv } from "@/lib/env";
import { adminApiGuard, jsonError } from "@/server/admin/api-guard";
import { checkRateLimit, RATE_RULES } from "@/server/rate-limit";
import { deleteLocalObject, publicUrlForKey, readStoredObject } from "@/server/storage";

const bodySchema = z.object({ key: z.string().max(100) });

/**
 * 2. adım: yüklenen nesneyi sharp ile GERÇEKTEN çözümleyip doğrular (uzantıya/Content-Type'a güvenilmez),
 * boyutlarını okur ve LQIP (blur placeholder) üretir. Geçersizse yerel dosya silinir.
 * (R2'de reddedilen nesne bu sürümde silinmez; kovada kısa ömürlü "products/" yaşam döngüsü kuralı önerilir.)
 */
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
  if (!body.success || !isValidImageKey(body.data.key)) return jsonError("Geçersiz istek.", 400);
  const key = body.data.key;

  const bytes = await readStoredObject(key);
  if (!bytes) return jsonError("Yüklenen dosya bulunamadı ya da çok büyük.", 422);

  const reject = async (message: string) => {
    if (getStorageEnv().mode === "local") await deleteLocalObject(key);
    return jsonError(message, 422);
  };

  try {
    const { default: sharp } = await import("sharp");
    const image = sharp(bytes, { limitInputPixels: IMAGE_MAX_PIXELS, failOn: "error" });
    const meta = await image.metadata();
    // EXIF yönü 5–8 ise görüntü 90° döndürülerek gösterilir → genişlik/yükseklik yer değiştirir.
    const swap = (meta.orientation ?? 1) >= 5;
    const inspected = inspectImage(
      { format: meta.format, width: swap ? meta.height : meta.width, height: swap ? meta.width : meta.height },
      bytes.length,
    );
    if (!inspected.ok) return await reject(inspected.message);
    if (inspected.ext !== extOfKey(key)) return await reject("Dosya içeriği uzantısıyla uyuşmuyor.");

    const blur = await sharp(bytes, { limitInputPixels: IMAGE_MAX_PIXELS })
      .rotate()
      .resize(16, 16, { fit: "inside" })
      .webp({ quality: 30 })
      .toBuffer();
    return NextResponse.json(
      {
        url: publicUrlForKey(key),
        width: inspected.width,
        height: inspected.height,
        blurData: `data:image/webp;base64,${blur.toString("base64")}`,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return await reject("Görsel okunamadı ya da bozuk.");
  }
}
