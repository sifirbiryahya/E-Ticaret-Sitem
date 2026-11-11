import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-seo";
import { LegalDraft } from "@/components/shop/legal-draft";

export const metadata: Metadata = pageMetadata({
  title: "Mesafeli Satış Sözleşmesi",
  description: "Mesafeli satış sözleşmesi koşulları.",
  path: "/mesafeli-satis-sozlesmesi",
  noindex: true,
});

export default function DistanceSalesContractPage() {
  return (
    <LegalDraft
      title="Mesafeli Satış Sözleşmesi"
      sections={["Taraflar", "Sözleşmenin konusu", "Ödeme ve teslimat", "Cayma hakkı ve iade", "Uyuşmazlıkların çözümü"]}
    />
  );
}
