import { siteConfig } from "@/config/site";
import { Container } from "@/components/ui/container";

type LegalDraftProps = {
  title: string;
  /** Sayfa türüne göre "içerik eklenecek" bölümleri (yalnız başlık; hukuki metin YAZILMAZ). */
  sections: readonly string[];
  /** Bölümlerin altına eklenen etkileşimli içerik (ör. çerez ayarları düğmesi). */
  children?: React.ReactNode;
};

const SELLER_ROWS: readonly { label: string; value: string }[] = [
  { label: "E-posta", value: siteConfig.contact.email },
  { label: "Telefon", value: siteConfig.contact.phone },
  { label: "Adres", value: siteConfig.contact.address },
  { label: "Vergi dairesi", value: siteConfig.contact.taxOffice },
  { label: "Vergi / MERSİS no", value: siteConfig.contact.taxNo },
];

/**
 * Yasal sayfa YER TUTUCUSU (PAGES-SPEC "Statik / diğer"): koyu tema, ≈ 800 px okuma sütunu.
 * İçerik kullanıcıdan/hukuk danışmanından gelecek; burada hukuki metin ya da uydurma satıcı bilgisi yoktur.
 * Satıcı bilgileri yalnız `siteConfig.contact` doluysa gösterilir. Canlıya çıkmadan gerçek metin ŞART.
 */
export function LegalDraft({ title, sections, children }: LegalDraftProps) {
  const seller = SELLER_ROWS.filter((row) => row.value);
  return (
    <Container className="pt-10 pb-20">
      <article className="mx-auto max-w-(--container-legal)">
        <h1 className="text-28 font-extrabold">{title}</h1>
        <p
          role="note"
          className="mt-6 border border-fg px-4 py-3 text-15 font-semibold"
        >
          TASLAK — içerik kullanıcıdan gelecek. Bu sayfa yer tutucudur; yayına çıkmadan önce gerçek ve hukuken
          onaylı metin eklenmelidir.
        </p>

        {seller.length > 0 ? (
          <section aria-labelledby="satici-baslik" className="mt-8">
            <h2 id="satici-baslik" className="text-xl font-bold">
              Satıcı Bilgileri
            </h2>
            <dl className="mt-3 flex flex-col gap-1 text-15">
              {seller.map((row) => (
                <div key={row.label} className="flex gap-3">
                  <dt className="w-40 shrink-0 text-fg-muted">{row.label}</dt>
                  <dd>{row.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        ) : null}

        {sections.map((section) => (
          <section key={section} className="mt-8">
            <h2 className="text-xl font-bold">{section}</h2>
            <p className="mt-2 text-15 text-fg-muted">[METİN GELECEK]</p>
          </section>
        ))}
        {children}
      </article>
    </Container>
  );
}
