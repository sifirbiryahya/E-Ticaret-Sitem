import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-seo";
import { ContactForm } from "@/components/shop/contact-form";
import { Container } from "@/components/ui/container";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = pageMetadata({
  title: "İletişim",
  description: "Sorularınız için bize yazın.",
  path: "/iletisim",
});

const INFO_ROWS: readonly { label: string; value: string }[] = [
  { label: "E-posta", value: siteConfig.contact.email },
  { label: "Telefon", value: siteConfig.contact.phone },
  { label: "Adres", value: siteConfig.contact.address },
].filter((row) => row.value);

/** İletişim (REF-YOK, türetildi): okuma sütunu + bilgi bloğu (yalnız dolu alanlar) + form. */
export default function ContactPage() {
  return (
    <Container className="pt-10 pb-20">
      <div className="mx-auto max-w-(--container-legal)">
        <h1 className="text-28 font-extrabold">İletişim</h1>
        <p className="mt-3 text-15 text-review-text">
          Sipariş, ürün veya iade ile ilgili sorularınız için formu doldurabilirsiniz.
        </p>

        {INFO_ROWS.length > 0 ? (
          <dl className="mt-6 flex flex-col gap-1 text-15">
            {INFO_ROWS.map((row) => (
              <div key={row.label} className="flex gap-3">
                <dt className="w-24 shrink-0 text-fg-muted">{row.label}</dt>
                <dd>{row.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}

        <div className="mt-8">
          <ContactForm />
        </div>
      </div>
    </Container>
  );
}
