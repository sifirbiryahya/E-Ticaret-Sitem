/**
 * İstemci IP'si (oran sınırı + iyzico `buyer.ip`). Başlık adı GÜVENİLİR barındırıcı başlığıdır
 * (`AUTH_IP_HEADER`); tanımsızsa `x-forwarded-for` (geliştirme/e2e). Canlıda mutlaka ayarla (CHECKLIST-LAUNCH).
 * Saf: başlıklar dışarıdan verilir.
 */

const IPV4 = /^(?:\d{1,3}\.){3}\d{1,3}$/;
const IPV6 = /^[0-9a-fA-F:]{2,45}$/;

function plausible(value: string): boolean {
  return value.length <= 45 && (IPV4.test(value) || (value.includes(":") && IPV6.test(value)));
}

/** Geçerli bir IP bulamazsa `null`. `x-forwarded-for` listesinde ilk öğe alınır. */
export function pickClientIp(
  headers: { get(name: string): string | null },
  headerName: string = "x-forwarded-for",
): string | null {
  const raw = headers.get(headerName);
  if (!raw) return null;
  const first = raw.split(",")[0]?.trim();
  if (!first) return null;
  return plausible(first) ? first : null;
}
