import type { Metadata } from "next";
import { AccountNav } from "@/components/account/account-nav";
import { requireUser } from "@/server/session";

export const metadata: Metadata = {
  title: { default: "Hesabım", template: "%s · Hesabım" },
  robots: { index: false, follow: false },
};

/**
 * Hesap alanı (REF-YOK, türetildi; koyu tema, sade). Dinamik (`cookies()`), önbelleksiz.
 * Asıl yetki kontrolü burada ve veri okuyan her sayfada `requireUser()`; proxy yalnız ön kontrol.
 */
export default async function AccountLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const session = await requireUser();
  return (
    <div className="mx-auto w-full max-w-(--container-account) px-4 pt-10 pb-16 lg:pt-16">
      <h1 className="text-28 font-extrabold lg:text-32">Hesabım</h1>
      <p className="mt-1 text-15 text-fg-muted">Merhaba, {session.user.name}</p>
      <div className="mt-8">
        <AccountNav />
      </div>
      <div className="pt-8">{children}</div>
    </div>
  );
}
