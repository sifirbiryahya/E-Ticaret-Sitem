import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-seo";
import { LegalDraft } from "@/components/shop/legal-draft";

export const metadata: Metadata = pageMetadata({
  title: "Kargo ve İade",
  description: "Kargo süresi, ücreti, cayma hakkı ve iade koşulları.",
  path: "/kargo-ve-iade",
  noindex: true,
});

export default function ShippingReturnsPage() {
  return (
    <LegalDraft
      title="Kargo ve İade"
      sections={["Kargo süresi ve ücreti", "Cayma hakkı", "İade koşulları ve istisnalar", "İade süreci"]}
    />
  );
}
