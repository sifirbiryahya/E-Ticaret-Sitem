import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-seo";
import { CookieSettingsButton } from "@/components/layout/cookie-consent";
import { LegalDraft } from "@/components/shop/legal-draft";

export const metadata: Metadata = pageMetadata({
  title: "Çerez Politikası",
  description: "Kullandığımız çerezler ve tercihlerinizi nasıl yönetebileceğiniz.",
  path: "/cerez-politikasi",
  noindex: true,
});

export default function CookiePolicyPage() {
  return (
    <LegalDraft
      title="Çerez Politikası"
      sections={["Çerez nedir", "Zorunlu çerezler", "Analitik çerezler", "Pazarlama çerezleri", "Çerez tercihlerini yönetme"]}
    >
      <div className="mt-8">
        <CookieSettingsButton />
      </div>
    </LegalDraft>
  );
}
