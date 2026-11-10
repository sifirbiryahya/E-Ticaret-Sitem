import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/page-header";
import { FREE_SHIPPING_THRESHOLD_MINOR, SHIPPING_FEE_MINOR } from "@/config/shipping";
import { siteConfig } from "@/config/site";
import { LOW_STOCK_THRESHOLD } from "@/lib/admin/constants";
import { getPaymentEnv, getStorageEnv } from "@/lib/env";
import { formatTRY } from "@/lib/money";
import { requireAdmin } from "@/server/session";

export const metadata: Metadata = { title: "Ayarlar" };

const STORAGE_LABEL = {
  r2: "S3 uyumlu depolama (R2) — yapılandırıldı",
  local: "Yerel disk (yalnız geliştirme) — canlıda S3_* değişkenleri gerekir",
  disabled: "Kapalı — görsel yüklemek için S3_* değişkenlerini tanımlayın",
} as const;

function Row({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <div className="grid gap-1 border-b border-surface-line py-4 sm:grid-cols-[16rem_1fr]">
      <dt className="text-sm font-semibold">{label}</dt>
      <dd>
        <p className="text-15">{children}</p>
        {hint ? <p className="mt-1 text-13 text-fg-muted">{hint}</p> : null}
      </dd>
    </div>
  );
}

/** Salt-okunur ayarlar (REF-YOK). Değerler koddadır; düzenlenebilir ayar tablosu MVP dışı. */
export default async function AdminSettingsPage() {
  const session = await requireAdmin();
  let storage: keyof typeof STORAGE_LABEL;
  try {
    storage = getStorageEnv().mode;
  } catch {
    storage = "disabled";
  }
  let payment: string;
  try {
    const env = getPaymentEnv();
    payment =
      env.mode === "iyzico"
        ? "iyzico (gerçek ödeme sağlayıcısı)"
        : env.demo
          ? "Demo (sahte) ödeme — gerçek ödeme alınmaz"
          : "e2e sahte sağlayıcı (yalnız test)";
  } catch {
    payment = "Yapılandırılmamış — PAYMENT_PROVIDER=demo ya da ödeme anahtarları gerekli";
  }
  return (
    <>
      <PageHeader title="Ayarlar" description="Bu değerler kodda/ortamda tanımlıdır; burada yalnız görüntülenir." />
      <dl className="max-w-3xl border-t border-surface-line">
        <Row label="Marka adı" hint="src/config/site.ts → siteConfig.name">
          {siteConfig.name}
        </Row>
        <Row label="Kargo ücreti" hint="src/config/shipping.ts — varsayım; gerçek değeri onaylayın.">
          {formatTRY(SHIPPING_FEE_MINOR)}
        </Row>
        <Row label="Ücretsiz kargo eşiği" hint="Bu tutarın ÜZERİNDEKİ siparişlerde kargo ücretsiz.">
          {formatTRY(FREE_SHIPPING_THRESHOLD_MINOR)}
        </Row>
        <Row label="Düşük stok uyarısı">{LOW_STOCK_THRESHOLD} adet ve altı</Row>
        <Row label="Ödeme sağlayıcısı" hint="PAYMENT_PROVIDER ortam değişkeni. Demo kipi canlı bir mağazada kullanılmamalıdır.">
          {payment}
        </Row>
        <Row label="Görsel depolama">{STORAGE_LABEL[storage]}</Row>
        <Row label="Giriş yapan yönetici">
          {session.user.name} · {session.user.email}
        </Row>
      </dl>
    </>
  );
}
