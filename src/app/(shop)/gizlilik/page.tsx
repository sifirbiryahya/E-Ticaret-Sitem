import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-seo";
import { LegalDraft } from "@/components/shop/legal-draft";

export const metadata: Metadata = pageMetadata({
  title: "Gizlilik Sözleşmesi",
  description: "Kişisel verilerinizin nasıl toplandığı ve kullanıldığı.",
  path: "/gizlilik",
  noindex: true,
});

export default function PrivacyPage() {
  return (
    <LegalDraft
      title="Gizlilik Sözleşmesi"
      sections={["Toplanan veriler", "Verilerin kullanım amacı", "Verilerin paylaşımı", "Saklama süresi", "Haklarınız"]}
    />
  );
}
