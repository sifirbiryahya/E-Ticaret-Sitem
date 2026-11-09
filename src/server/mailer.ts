import "server-only";

/**
 * İşlemsel e-posta soyutlaması. Faz 9: sağlayıcı YOK → geliştirmede konsola yazılır ve
 * (yalnız production dışında) bellekte tutulur ki e2e doğrulama bağlantısını okuyabilsin.
 * Faz 10'da Resend bağlanınca yalnız `deliver()` değişir.
 * Production'da sağlayıcı yokken içerik (bağlantı/token) LOGLANMAZ.
 */
export type Mail = { to: string; subject: string; text: string };

type Mailbox = { sent: Mail[] };
const globalForMail = globalThis as unknown as { __mailbox?: Mailbox };
const mailbox: Mailbox = (globalForMail.__mailbox ??= { sent: [] });

function isLocalHost(): boolean {
  try {
    const host = new URL(process.env.BETTER_AUTH_URL ?? "http://localhost:3000").hostname;
    return host === "localhost" || host === "127.0.0.1";
  } catch {
    return false;
  }
}

/** Production'da yalnız `E2E_TEST_MODE=1` VE yerel `BETTER_AUTH_URL` ile (canlı alan adında asla). */
export function isMailCaptureEnabled(): boolean {
  return process.env.NODE_ENV !== "production" || (process.env.E2E_TEST_MODE === "1" && isLocalHost());
}

async function deliver(mail: Mail): Promise<void> {
  if (!isMailCaptureEnabled()) {
    console.warn("[mailer] E-posta sağlayıcısı yapılandırılmadı; e-posta gönderilmedi.");
    return;
  }
  mailbox.sent.push(mail);
  if (mailbox.sent.length > 50) mailbox.sent.shift();
  // Gövde (bağlantı/jeton) yalnız geliştirmede konsola yazılır; test modunda yalnız konu.
  if (process.env.NODE_ENV !== "production") {
    console.info(`[mailer] → ${mail.to} · ${mail.subject}\n${mail.text}`);
  } else {
    console.info(`[mailer] yakalandı · ${mail.subject}`);
  }
}

/** Zamanlama/numaralandırma farkı yaratmamak için çağıran `void` ile bekletmez. */
export async function sendMail(mail: Mail): Promise<void> {
  try {
    await deliver(mail);
  } catch (error) {
    console.error("[mailer] gönderim hatası", error instanceof Error ? error.message : "bilinmiyor");
  }
}

/** Yalnız dev/test: `to` adresine giden son e-posta (production'da her zaman `undefined`). */
export function peekLastMail(to: string): Mail | undefined {
  if (!isMailCaptureEnabled()) return undefined;
  for (let i = mailbox.sent.length - 1; i >= 0; i--) {
    if (mailbox.sent[i].to === to) return mailbox.sent[i];
  }
  return undefined;
}

export function verificationMail(name: string, to: string, url: string, brand: string): Mail {
  return {
    to,
    subject: `${brand} — E-posta adresinizi doğrulayın`,
    text: `Merhaba ${name},\n\nHesabınızı etkinleştirmek için bağlantıya tıklayın:\n${url}\n\nBu işlemi siz yapmadıysanız bu e-postayı yok sayabilirsiniz.`,
  };
}

export function resetPasswordMail(name: string, to: string, url: string, brand: string): Mail {
  return {
    to,
    subject: `${brand} — Şifre sıfırlama`,
    text: `Merhaba ${name},\n\nŞifrenizi sıfırlamak için bağlantıya tıklayın (1 saat geçerli):\n${url}\n\nBu isteği siz yapmadıysanız bu e-postayı yok sayabilirsiniz.`,
  };
}
