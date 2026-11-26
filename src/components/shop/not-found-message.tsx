import { StatusMessage } from "@/components/shop/status-message";
import { ButtonLink } from "@/components/ui/button";

/** 404 gövdesi: kök `not-found` (eşleşmeyen adres) ve `(shop)` içindeki `notFound()` çağrıları ortak kullanır. */
export function NotFoundMessage() {
  return (
    <StatusMessage
      code="404"
      title="Sayfa bulunamadı"
      description="Aradığın sayfa taşınmış, kaldırılmış ya da hiç var olmamış olabilir. Adresi kontrol et ya da alışverişe ana sayfadan devam et."
    >
      <ButtonLink href="/" variant="inverse">
        Ana sayfaya dön
      </ButtonLink>
      <ButtonLink href="/ara" variant="cta-text">
        Ürün ara
      </ButtonLink>
    </StatusMessage>
  );
}
