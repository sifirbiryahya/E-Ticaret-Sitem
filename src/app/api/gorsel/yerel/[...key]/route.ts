import { IMAGE_TYPES, extOfKey, isValidImageKey } from "@/lib/admin/image-rules";
import { getStorageEnv } from "@/lib/env";
import { readLocalObject } from "@/server/storage";

const MIME_BY_EXT: Record<string, string> = Object.fromEntries(
  Object.entries(IMAGE_TYPES).map(([mime, ext]) => [ext, mime]),
);

/** Yerel kipte yüklenen görselleri sunar (herkese açık; YALNIZ geliştirme / yerel e2e). Diğer kiplerde 404. */
export async function GET(_request: Request, { params }: { params: Promise<{ key: string[] }> }) {
  if (getStorageEnv().mode !== "local") return new Response("Not found", { status: 404 });
  const { key: segments } = await params;
  const key = segments.join("/");
  if (!isValidImageKey(key)) return new Response("Not found", { status: 404 });
  const bytes = await readLocalObject(key);
  const type = MIME_BY_EXT[extOfKey(key)];
  if (!bytes || !type) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": type,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'",
      // Anahtar UUID'li ve değişmez → uzun önbellek güvenli.
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
