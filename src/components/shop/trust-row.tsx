import { Icon } from "@/components/icons";
import { Container } from "@/components/ui/container";
import { siteConfig } from "@/config/site";

/** Ana sayfa güven satırı (REFERENCE-NOTES C9): ikon üstte, metin altta, ortalı. İçerik `siteConfig`'ten. */
export function TrustRow() {
  const items = siteConfig.trustItems;
  if (items.length === 0) return null;
  return (
    <section aria-label="Güvence" className="py-14">
      <Container variant="wide">
        <ul className="mx-auto grid max-w-trust grid-cols-1 gap-8 text-center sm:grid-cols-3">
          {items.map((item) => (
            <li key={item.text} className="flex flex-col items-center gap-3">
              <Icon name={item.icon} className="size-8" />
              <p className="text-sm">{item.text}</p>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
