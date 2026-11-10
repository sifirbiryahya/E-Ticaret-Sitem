"use client";

import { useState, type FormEvent } from "react";
import { CheckoutInput } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import type { CartLine } from "@/lib/cart";
import { formatTRY } from "@/lib/money";
import { quoteCoupon, type AppliedCoupon } from "./coupon-api";

type CouponBoxProps = {
  lines: readonly CartLine[];
  applied: AppliedCoupon | null;
  /** Ödeme isteğinden dönen kupon hatası (ör. kupon bu arada geçersiz oldu). */
  externalError?: string | null;
  disabled?: boolean;
  onApplied: (coupon: AppliedCoupon) => void;
  onRemoved: () => void;
};

/**
 * K1: `İndirim Kodu` girdi + koyu `Uygula` (ref 11). Doğrulama sunucuda (`/api/checkout/coupon`);
 * geçersiz kod → satır içi hata. Uygulanınca özet satırı + "Kaldır".
 */
export function CouponBox({ lines, applied, externalError, disabled, onApplied, onRemoved }: CouponBoxProps) {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const value = code.trim();
    if (!value) {
      setError("Kupon kodu girin");
      return;
    }
    setBusy(true);
    setError(null);
    const result = await quoteCoupon(value, lines);
    setBusy(false);
    if (result.ok) {
      setCode("");
      onApplied(result.coupon);
    } else {
      setError(result.message);
    }
  }

  const shownError = error ?? externalError ?? null;

  return (
    <section aria-labelledby="kupon-baslik">
      <h2 id="kupon-baslik" className="text-xl font-light">
        İndirim Kodu
      </h2>
      {applied ? (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-co border border-line bg-co-panel px-4 py-3 text-15">
          <p>
            <span className="font-semibold">{applied.code}</span> uygulandı
            <span className="text-co-subtle"> · −{formatTRY(applied.discountMinor)}</span>
          </p>
          <button
            type="button"
            onClick={onRemoved}
            disabled={disabled}
            className="min-h-hit px-1 font-medium underline underline-offset-4 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Kaldır<span className="sr-only"> ({applied.code})</span>
          </button>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="mt-3 flex items-start gap-3">
          <CheckoutInput
            label="İndirim kodu ekle"
            className="min-w-0 flex-1"
            value={code}
            onChange={(event) => setCode(event.target.value)}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={32}
            disabled={disabled}
            error={shownError ?? undefined}
          />
          <Button type="submit" variant="checkout" className="w-33 shrink-0" loading={busy} disabled={disabled}>
            Uygula
          </Button>
        </form>
      )}
    </section>
  );
}
