/** Better Auth istemci hatalarını kullanıcıya gösterilecek JENERİK Türkçe mesaja çevirir. */
type AuthError = { status?: number; message?: string } | null | undefined;

export const MSG_RATE_LIMIT = "Çok fazla deneme yaptınız. Lütfen biraz bekleyip tekrar deneyin.";
export const MSG_NETWORK = "Bağlantı hatası. Lütfen tekrar deneyin.";

export function signInErrorMessage(error: AuthError): string {
  if (error?.status === 429) return MSG_RATE_LIMIT;
  if (error?.status === 403) return "E-posta adresinizi doğrulamanız gerekiyor. Doğrulama bağlantısı gönderildi.";
  if (!error?.status) return MSG_NETWORK;
  // 401 ve diğerleri: hesap var/yok bilgisi sızdırılmaz.
  return "E-posta veya şifre hatalı";
}

export function genericErrorMessage(error: AuthError, fallback: string): string {
  if (error?.status === 429) return MSG_RATE_LIMIT;
  if (!error?.status) return MSG_NETWORK;
  return fallback;
}
