import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-seo";
import { LegalDraft } from "@/components/shop/legal-draft";

export const metadata: Metadata = pageMetadata({
  title: "Kullanıcı Sözleşmesi",
  description: "Site ve üyelik kullanım koşulları.",
  path: "/kullanici-sozlesmesi",
  noindex: true,
});

export default function TermsOfUsePage() {
  return (
    <LegalDraft
      title="Kullanıcı Sözleşmesi"
      sections={["Taraflar ve kapsam", "Üyelik koşulları", "Kullanıcı yükümlülükleri", "Fikri mülkiyet", "Sözleşmenin sona ermesi"]}
    />
  );
}
