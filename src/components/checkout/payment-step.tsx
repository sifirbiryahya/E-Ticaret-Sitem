"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/field";
import { Loading } from "@/components/ui/spinner";
import { IyzicoForm } from "./iyzico-form";

export type PaymentPhase =
  | { kind: "ready" }
  | { kind: "creating" }
  | { kind: "form"; content: string; orderNumber: string; demo: boolean };

type PaymentStepProps = {
  phase: PaymentPhase;
  /** Son denemenin hatası (rate limit, ödeme sağlayıcısı, sepet değişti…). */
  error: string | null;
  onStart: () => void;
};

const linkClass = "font-medium underline underline-offset-2";

/**
 * Adım 3 — Ödeme (PAGES-SPEC K4). İki ZORUNLU onay (Ön Bilgilendirme Formu + Mesafeli Satış Sözleşmesi);
 * onaysız "Ödemeye geç" pasif ve sunucu zaten `acceptTerms/acceptPreInfo: true` ister. Onaydan sonra
 * `createCheckoutSessionAction` → ödeme formu (gerçek kipte kart verisi bizim sunucuya girmez; demo kipinde kart hiç istenmez).
 */
export function PaymentStep({ phase, error, onStart }: PaymentStepProps) {
  const [preInfo, setPreInfo] = useState(false);
  const [terms, setTerms] = useState(false);
  const hintId = useId();
  const locked = phase.kind !== "ready";
  const accepted = preInfo && terms;

  return (
    <div className="flex flex-col gap-6">
      <fieldset disabled={locked} className="flex flex-col gap-4">
        <legend className="sr-only">Sözleşme onayları</legend>
        <Checkbox
          checked={preInfo}
          onChange={(event) => setPreInfo(event.target.checked)}
          className="items-start"
          label={
            <span className="text-13">
              <Link href="/on-bilgilendirme-formu" target="_blank" rel="noopener" className={linkClass}>
                Ön Bilgilendirme Formu
              </Link>
              &apos;nu okudum, onaylıyorum.
            </span>
          }
        />
        <Checkbox
          checked={terms}
          onChange={(event) => setTerms(event.target.checked)}
          className="items-start"
          label={
            <span className="text-13">
              <Link href="/mesafeli-satis-sozlesmesi" target="_blank" rel="noopener" className={linkClass}>
                Mesafeli Satış Sözleşmesi
              </Link>
              &apos;ni okudum, onaylıyorum.
            </span>
          }
        />
      </fieldset>

      {error ? (
        <p role="alert" className="text-13 font-medium text-co-danger">
          {error}
        </p>
      ) : null}

      {phase.kind === "form" ? (
        <div className="flex flex-col gap-3">
          {phase.demo ? null : (
            <p className="text-13 text-co-subtle">
              Kart bilgileriniz ödeme sağlayıcısının güvenli formunda girilir; sunucularımıza ulaşmaz.
            </p>
          )}
          <IyzicoForm content={phase.content} />
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <Button
            type="button"
            variant="checkout"
            disabled={!accepted}
            loading={phase.kind === "creating"}
            aria-describedby={accepted ? undefined : hintId}
            onClick={onStart}
          >
            Ödemeye geç
          </Button>
          {!accepted ? (
            <p id={hintId} className="text-13 text-co-subtle">
              Devam etmek için iki sözleşmeyi de onaylayın.
            </p>
          ) : null}
        </div>
      )}
      {phase.kind === "creating" ? <Loading label="Ödeme formu hazırlanıyor" className="py-0" /> : null}
    </div>
  );
}
