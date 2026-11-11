import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-seo";
import { LegalDraft } from "@/components/shop/legal-draft";

export const metadata: Metadata = pageMetadata({
  title: "Ön Bilgilendirme Formu",
  description: "Sipariş öncesi ön bilgilendirme formu.",
  path: "/on-bilgilendirme-formu",
  noindex: true,
});

export default function PreInformationFormPage() {
  return (
    <LegalDraft
      title="Ön Bilgilendirme Formu"
      sections={["Satıcı bilgileri", "Ürün ve fiyat bilgisi", "Ödeme ve teslimat bilgisi", "Cayma hakkı"]}
    />
  );
}
