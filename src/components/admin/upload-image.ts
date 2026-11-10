import { checkUploadRequest } from "@/lib/admin/image-rules";

export type UploadedImage = { url: string; width: number; height: number; blurData: string };

async function readError(response: Response, fallback: string): Promise<string> {
  try {
    const body = (await response.json()) as { error?: unknown };
    return typeof body.error === "string" ? body.error : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Tarayıcıdan yükleme: 1) imza al → 2) dosyayı doğrudan depoya PUT et → 3) sunucuda doğrulat + blur üret.
 * Tür/boyut burada yalnızca hızlı geri bildirim içindir; asıl doğrulama sunucudadır.
 */
export async function uploadImage(file: File, folder: "products" | "collections"): Promise<UploadedImage> {
  const check = checkUploadRequest(file.type, file.size);
  if (!check.ok) throw new Error(check.message);

  const sign = await fetch("/api/yonetim/gorsel/imza", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contentType: file.type, size: file.size, folder }),
  });
  if (!sign.ok) throw new Error(await readError(sign, "Yükleme başlatılamadı."));
  const target = (await sign.json()) as {
    key: string;
    uploadUrl: string;
    method: "PUT";
    headers: Record<string, string>;
  };

  const put = await fetch(target.uploadUrl, { method: target.method, headers: target.headers, body: file });
  if (!put.ok) throw new Error(await readError(put, "Dosya yüklenemedi."));

  const done = await fetch("/api/yonetim/gorsel/tamamla", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ key: target.key }),
  });
  if (!done.ok) throw new Error(await readError(done, "Görsel doğrulanamadı."));
  return (await done.json()) as UploadedImage;
}
