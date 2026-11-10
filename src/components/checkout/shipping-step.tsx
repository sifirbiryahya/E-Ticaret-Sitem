"use client";

import { Button } from "@/components/ui/button";
import { FREE_SHIPPING_THRESHOLD_MINOR } from "@/config/shipping";
import { formatTRY } from "@/lib/money";
import { RadioCard } from "./radio-card";

type ShippingStepProps = {
  /** Gösterilen kargo ücreti (kuruş); 0 → "Ücretsiz". Sunucu ödemede yeniden hesaplar. */
  shippingMinor: number;
  onContinue: () => void;
};

/**
 * Adım 2 — Kargo (PAGES-SPEC K3, REF-YOK türetildi). Tek "Standart Kargo" radyo kartı (kullanıcı kararı);
 * ücret ve ücretsiz eşiği `config/shipping.ts`'ten. Teslim süresi verisi olmadığı için yazılmaz.
 */
export function ShippingStep({ shippingMinor, onContinue }: ShippingStepProps) {
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        onContinue();
      }}
      className="flex flex-col gap-6"
    >
      <fieldset>
        <legend className="sr-only">Kargo yöntemi</legend>
        <RadioCard
          name="kargo"
          value="standard"
          checked
          readOnly
          onChange={() => undefined}
          selected
          title="Standart Kargo"
          aside={shippingMinor === 0 ? "Ücretsiz" : formatTRY(shippingMinor)}
          hint={
            shippingMinor === 0
              ? "Bu sipariş ücretsiz kargo kapsamında."
              : `${formatTRY(FREE_SHIPPING_THRESHOLD_MINOR)} üzeri siparişlerde kargo ücretsizdir.`
          }
        />
      </fieldset>
      <Button type="submit" variant="checkout">
        Ödemeye Devam Et
      </Button>
    </form>
  );
}
