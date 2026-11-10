import type { Metadata } from "next";
import { LegalDraft } from "@/components/shop/legal-draft";

export const metadata: Metadata = {
  title: "Ön Bilgilendirme Formu",
  robots: { index: false, follow: true },
};

export default function PreInformationFormPage() {
  return (
    <LegalDraft
      title="Ön Bilgilendirme Formu"
      sections={["Satıcı bilgileri", "Ürün ve fiyat bilgisi", "Ödeme ve teslimat bilgisi", "Cayma hakkı"]}
    />
  );
}
