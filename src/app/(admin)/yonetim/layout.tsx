import type { Metadata } from "next";
import { AdminNav } from "@/components/admin/admin-nav";
import { requireAdmin } from "@/server/session";

export const metadata: Metadata = {
  title: { default: "Yönetim", template: "%s · Yönetim" },
  robots: { index: false, follow: false },
};

/**
 * Yönetim alanı (REF-YOK, türetildi; koyu tema). Mağaza header/footer'ı YOK (ayrı route grubu).
 * Dinamik (`headers()`), önbelleksiz. Asıl yetki kontrolü burada VE her sayfada/action'da `requireAdmin()`
 * (layout'lar gezinmede yeniden çalışmayabilir → veri okuyan/yazan her yerde ayrıca çağrılır).
 */
export default async function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const session = await requireAdmin();
  return (
    <div className="min-h-dvh bg-bg text-fg lg:grid lg:grid-cols-[var(--spacing-admin-nav)_minmax(0,1fr)]">
      <a
        href="#icerik"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-(--z-toast) focus:bg-fg focus:px-4 focus:py-2 focus:text-header"
      >
        İçeriğe geç
      </a>
      <aside className="border-b border-header-line bg-header px-4 pt-3 lg:border-r lg:border-b-0 lg:p-0">
        <AdminNav userName={session.user.name} />
      </aside>
      <main id="icerik" className="w-full max-w-(--container-admin) px-4 py-8 lg:px-8 lg:py-10">
        {children}
      </main>
    </div>
  );
}
