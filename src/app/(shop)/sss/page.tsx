import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-seo";
import { LegalDraft } from "@/components/shop/legal-draft";

export const metadata: Metadata = pageMetadata({
  title: "Sıkça Sorulan Sorular",
  description: "Sipariş, kargo, iade ve üyelik hakkında sık sorulan sorular.",
  path: "/sss",
  noindex: true,
});

export default function FaqPage() {
  return (
    <LegalDraft
      title="Sıkça Sorulan Sorular"
      sections={["Sipariş ve ödeme", "Kargo ve teslimat", "İade ve değişim", "Üyelik ve hesap"]}
    />
  );
}
