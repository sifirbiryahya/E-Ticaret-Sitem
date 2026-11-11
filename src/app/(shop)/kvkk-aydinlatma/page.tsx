import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-seo";
import { LegalDraft } from "@/components/shop/legal-draft";

export const metadata: Metadata = pageMetadata({
  title: "KVKK Aydınlatma Metni",
  description: "Kişisel Verilerin Korunması Kanunu kapsamında aydınlatma metni.",
  path: "/kvkk-aydinlatma",
  noindex: true,
});

export default function KvkkPage() {
  return (
    <LegalDraft
      title="KVKK Aydınlatma Metni"
      sections={[
        "Veri sorumlusu",
        "İşlenen kişisel veriler ve amaçları",
        "Aktarım yapılan taraflar",
        "Toplama yöntemi ve hukuki sebep",
        "İlgili kişinin hakları",
      ]}
    />
  );
}
