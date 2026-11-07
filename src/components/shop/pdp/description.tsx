import { Accordion } from "@/components/ui/accordion";
import { sanitizeDescription } from "@/lib/sanitize";

type DescriptionProps = {
  descriptionHtml: string | null;
  features: readonly string[];
  sizeNote: string | null;
};

/**
 * "Ürün Açıklaması" accordion'u (PAGES-SPEC P10), varsayılan açık. HTML sunucuda temizlenir
 * (`sanitizeDescription`); vurgu `.accent`/`.warn` sınıflarıyla gelir, inline renk yoktur.
 */
export function Description({ descriptionHtml, features, sizeNote }: DescriptionProps) {
  const html = sanitizeDescription(descriptionHtml);
  if (!html && features.length === 0 && !sizeNote) return null;

  return (
    <Accordion
      defaultOpen={["aciklama"]}
      items={[
        {
          id: "aciklama",
          title: "Ürün Açıklaması",
          content: (
            <div className="prose-pdp text-sm leading-relaxed">
              {html ? <div dangerouslySetInnerHTML={{ __html: html }} /> : null}
              {features.length > 0 ? (
                <div className={html ? "mt-4" : undefined}>
                  <p className="font-bold">Ürün Özellikleri:</p>
                  <ul>
                    {features.map((feature) => (
                      <li key={feature}>{feature}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {sizeNote ? <p className="mt-4 text-danger italic">{sizeNote}</p> : null}
            </div>
          ),
        },
      ]}
    />
  );
}
