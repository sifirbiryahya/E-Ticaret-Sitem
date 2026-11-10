import { NextResponse } from "next/server";
import { IMAGE_MAX_BYTES, IMAGE_TYPES, extOfKey, isImageMime, isValidImageKey } from "@/lib/admin/image-rules";
import { getStorageEnv } from "@/lib/env";
import { adminApiGuard, jsonError } from "@/server/admin/api-guard";
import { writeLocalObject } from "@/server/storage";

/** Yerel kip yükleme (YALNIZ geliştirme / yerel e2e). R2 kipinde ve production'da 404. */
export async function PUT(request: Request) {
  if (getStorageEnv().mode !== "local") return jsonError("Bulunamadı.", 404);
  const guard = await adminApiGuard(request);
  if (!guard.ok) return guard.response;

  const key = new URL(request.url).searchParams.get("key");
  if (!isValidImageKey(key)) return jsonError("Geçersiz anahtar.", 400);

  const contentType = request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase();
  if (!isImageMime(contentType) || IMAGE_TYPES[contentType] !== extOfKey(key)) {
    return jsonError("Desteklenmeyen içerik türü.", 415);
  }
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > IMAGE_MAX_BYTES) return jsonError("Dosya çok büyük.", 413);
  if (!request.body) return jsonError("Gövde boş.", 400);

  // Akışı sayarak oku: Content-Length yalan söylese de sınır aşılırsa kes.
  const chunks: Uint8Array[] = [];
  let total = 0;
  const reader = request.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > IMAGE_MAX_BYTES) {
      await reader.cancel();
      return jsonError("Dosya çok büyük.", 413);
    }
    chunks.push(value);
  }
  if (total === 0) return jsonError("Gövde boş.", 400);

  try {
    await writeLocalObject(key, Buffer.concat(chunks));
  } catch {
    return jsonError("Dosya yazılamadı.", 409);
  }
  return new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
