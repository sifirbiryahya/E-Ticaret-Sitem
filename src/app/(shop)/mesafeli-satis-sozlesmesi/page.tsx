import type { Metadata } from "next";
import { LegalDraft } from "@/components/shop/legal-draft";

export const metadata: Metadata = {
  title: "Mesafeli Satış Sözleşmesi",
  robots: { index: false, follow: true },
};

export default function DistanceSalesContractPage() {
  return (
    <LegalDraft
      title="Mesafeli Satış Sözleşmesi"
      sections={["Taraflar", "Sözleşmenin konusu", "Ödeme ve teslimat", "Cayma hakkı ve iade", "Uyuşmazlıkların çözümü"]}
    />
  );
}
