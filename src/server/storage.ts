import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  IMAGE_MAX_BYTES,
  LOCAL_IMAGE_BASE,
  PLACEHOLDER_IMAGE_BASE,
  isValidImageKey,
  type ImageExt,
  type ImageMime,
} from "@/lib/admin/image-rules";
import { presignUrl } from "@/lib/admin/s3-sign";
import { getStorageEnv } from "@/lib/env";

/**
 * Görsel depolama: R2/S3 (ön imzalı PUT) ya da yerel disk (yalnız geliştirme/yerel e2e).
 * Çağıranlar `requireAdmin`/`adminApiGuard` ile yetkiyi önceden doğrulamış olmalıdır.
 * Anahtarlar HER ZAMAN `isValidImageKey` ile doğrulanır → dosya yoluna kullanıcı girdisi sızmaz.
 */

export type UploadFolder = "products" | "collections";

export type UploadTarget = {
  key: string;
  uploadUrl: string;
  method: "PUT";
  headers: Record<string, string>;
};

const LOCAL_ROOT = path.join(process.cwd(), ".uploads");
const PRESIGN_SECONDS = 300;

export function newImageKey(folder: UploadFolder, ext: ImageExt, now: Date = new Date()): string {
  const month = `${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  return `${folder}/${month}/${randomUUID()}.${ext}`;
}

/** Yükleme hedefi; depolama kapalıysa `null` (çağıran 503 döner). */
export function createUploadTarget(folder: UploadFolder, mime: ImageMime, ext: ImageExt): UploadTarget | null {
  const env = getStorageEnv();
  if (env.mode === "disabled") return null;
  const key = newImageKey(folder, ext);
  if (env.mode === "local") {
    return {
      key,
      uploadUrl: `/api/yonetim/gorsel/yerel?key=${encodeURIComponent(key)}`,
      method: "PUT",
      headers: { "Content-Type": mime },
    };
  }
  const endpoint = new URL(env.endpoint);
  const uploadUrl = presignUrl({
    method: "PUT",
    host: endpoint.host,
    path: `${endpoint.pathname.replace(/\/+$/, "")}/${env.bucket}/${key}`,
    region: "auto",
    accessKeyId: env.accessKeyId,
    secretAccessKey: env.secretAccessKey,
    expiresSeconds: PRESIGN_SECONDS,
    now: new Date(),
    signedHeaders: { "content-type": mime },
  });
  return { key, uploadUrl, method: "PUT", headers: { "Content-Type": mime } };
}

/** Veritabanına yazılacak herkese açık adres. */
export function publicUrlForKey(key: string): string {
  if (!isValidImageKey(key)) throw new RangeError("invalid image key");
  const env = getStorageEnv();
  if (env.mode === "r2") return `${env.publicUrl}/${key}`;
  return `${LOCAL_IMAGE_BASE}${key}`;
}

/** Ürün/koleksiyon kaydına yazılabilecek görsel adres tabanları (doğrulama için). */
export function allowedImageBases(): string[] {
  const env = getStorageEnv();
  const bases = [PLACEHOLDER_IMAGE_BASE];
  if (env.mode === "r2") bases.push(`${env.publicUrl}/`);
  if (env.mode === "local") bases.push(LOCAL_IMAGE_BASE);
  return bases;
}

function localPath(key: string): string {
  if (!isValidImageKey(key)) throw new RangeError("invalid image key");
  const full = path.join(LOCAL_ROOT, ...key.split("/"));
  // Savunma derinliği: anahtar doğrulaması zaten yol gezinmesini engeller.
  if (!full.startsWith(LOCAL_ROOT + path.sep)) throw new RangeError("invalid image key");
  return full;
}

/** Yerel kip: gövdeyi diske yazar (varsa üzerine yazmaz). */
export async function writeLocalObject(key: string, bytes: Buffer): Promise<void> {
  if (getStorageEnv().mode !== "local") throw new Error("local storage disabled");
  const target = localPath(key);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, bytes, { flag: "wx" });
}

export async function deleteLocalObject(key: string): Promise<void> {
  if (getStorageEnv().mode !== "local") return;
  await unlink(localPath(key)).catch(() => undefined);
}

export async function readLocalObject(key: string): Promise<Buffer | null> {
  if (getStorageEnv().mode !== "local") return null;
  try {
    return await readFile(localPath(key));
  } catch {
    return null;
  }
}

/** Yüklenen nesneyi okur (en fazla `IMAGE_MAX_BYTES`); yoksa/büyükse `null`. */
export async function readStoredObject(key: string): Promise<Buffer | null> {
  const env = getStorageEnv();
  if (env.mode === "local") return readLocalObject(key);
  if (env.mode !== "r2") return null;
  // Adres env tabanı + doğrulanmış anahtardan kurulur (kullanıcı URL'si getirilmez → SSRF yok).
  const response = await fetch(`${env.publicUrl}/${key}`, { cache: "no-store", redirect: "error" });
  if (!response.ok) return null;
  const declared = Number(response.headers.get("content-length") ?? "0");
  if (declared > IMAGE_MAX_BYTES) return null;
  if (!response.body) return null;
  // Akışı sayarak oku: Content-Length yoksa/yalansa bile sınırı aşan gövde belleğe alınmaz.
  const chunks: Uint8Array[] = [];
  let total = 0;
  const reader = response.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > IMAGE_MAX_BYTES) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}
