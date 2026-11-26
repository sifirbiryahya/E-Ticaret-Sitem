"use client";

import { useEffect } from "react";
import { StatusMessage } from "@/components/shop/status-message";
import { Button, ButtonLink } from "@/components/ui/button";

/**
 * Mağaza sayfalarında beklenmeyen hata (REF-YOK, türetildi). Header/footer `(shop)` düzeninden gelir.
 * Kullanıcıya teknik ayrıntı gösterilmez; yalnız sunucu loglarıyla eşleştirmek için `digest`.
 */
export default function ShopError({ error, retry }: { error: unknown; retry: () => void }) {
  const digest =
    error instanceof Error && "digest" in error && typeof error.digest === "string" ? error.digest : undefined;

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <StatusMessage
      code="500"
      title="Bir şeyler ters gitti"
      description="Sayfa yüklenirken beklenmeyen bir hata oluştu. Birazdan tekrar dene; sorun sürerse bize iletişim sayfasından ulaş."
    >
      <Button variant="inverse" onClick={() => retry()}>
        Tekrar dene
      </Button>
      <ButtonLink href="/" variant="cta-text">
        Ana sayfaya dön
      </ButtonLink>
      {digest ? <p className="text-13 text-fg-muted">Hata kodu: {digest}</p> : null}
    </StatusMessage>
  );
}
