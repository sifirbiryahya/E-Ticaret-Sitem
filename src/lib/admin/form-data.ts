/** FormData okuma yardımcıları (saf). Sunucu action'ları ham değeri okuyup zod ile doğrular. */

export function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

/** Onay kutusu: işaretliyse tarayıcı `on` gönderir, değilse alan hiç gelmez. */
export function checked(formData: FormData, key: string): boolean {
  return formData.get(key) === "on";
}

/** Boş metin → 0; sayı olmayan → NaN (zod `number` reddeder). */
export function intOrZero(formData: FormData, key: string): number {
  const raw = text(formData, key).trim();
  return raw === "" ? 0 : Number(raw);
}

const ID = /^[A-Za-z0-9_-]{1,40}$/;

/** Gizli `id` alanı: boş → `null` (yeni kayıt), geçerli → id, geçersiz → `undefined` (reddet). */
export function readId(formData: FormData): string | null | undefined {
  const raw = text(formData, "id");
  if (raw === "") return null;
  return ID.test(raw) ? raw : undefined;
}

export function isValidId(value: string): boolean {
  return ID.test(value);
}
