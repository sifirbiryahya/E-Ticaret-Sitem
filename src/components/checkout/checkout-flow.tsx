"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createCheckoutSessionAction } from "@/app/(checkout)/odeme/actions";
import { ButtonLink } from "@/components/ui/button";
import { Loading } from "@/components/ui/spinner";
import { CART_STORAGE_KEY, useCart } from "@/lib/cart-store";
import { buildSessionPayload, formatNationalPhone, type AddressStepResult } from "@/lib/checkout-form";
import { formatTRY } from "@/lib/money";
import { shippingFor } from "@/lib/pricing";
import { useCartPricing, useCartView, type CartRowNotice } from "@/components/shop/cart/use-cart-view";
import type { AddressDto } from "@/server/addresses";
import { AddressStep } from "./address-step";
import { CheckoutShell } from "./checkout-shell";
import { quoteCoupon, type AppliedCoupon } from "./coupon-api";
import { CouponBox } from "./coupon-box";
import { OrderSummaryPanel, type SummaryItem } from "./order-summary-panel";
import { PaymentStep, type PaymentPhase } from "./payment-step";
import { ShippingStep } from "./shipping-step";
import { StepSection, type StepStatus } from "./step-section";
import { SummaryToggle } from "./summary-toggle";

type CheckoutFlowProps = {
  /** Girişli kullanıcı (sunucuda okunur); misafirde `null`. */
  user: { email: string } | null;
  addresses: readonly AddressDto[];
};

type Step = 1 | 2 | 3;

const NOTICE_TEXT: Record<CartRowNotice, string> = {
  OUT_OF_STOCK: "Bu beden tükendi.",
  QTY_REDUCED: "Stok sınırlı olduğu için adet güncellendi.",
  PRICE_CHANGED: "Ürün fiyatı güncellendi.",
};

type FinalTotals = { subtotalMinor: number; discountMinor: number; shippingMinor: number; totalMinor: number };

/**
 * Ödeme akışı (istemci): sepeti store'dan okur (header yok → kendisi `rehydrate` eder), `/api/cart/price` ile
 * sunucuda fiyatlar, 3 adım yürütür. İstemci yalnız satır kimliği/adet/adres/kupon KODU yollar; gösterilen
 * tutarlar sunucu cevaplarından gelir ve ödeme anında sunucu her şeyi DB'den yeniden hesaplar.
 */
export function CheckoutFlow({ user, addresses }: CheckoutFlowProps) {
  const router = useRouter();
  const view = useCartView();
  useCartPricing(true);
  const lines = useCart((state) => state.lines);

  // Header yok: localStorage'dan sepeti kendimiz yükleriz; başka sekmede değişirse yeniden oku.
  useEffect(() => {
    void useCart.persist.rehydrate();
    function onStorage(event: StorageEvent) {
      if (event.key === CART_STORAGE_KEY || event.key === null) void useCart.persist.rehydrate();
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // Boş sepet → sepet sayfası.
  useEffect(() => {
    if (view.empty) router.replace("/sepet");
  }, [view.empty, router]);

  const [step, setStep] = useState<Step>(1);
  const [address, setAddress] = useState<AddressStepResult | null>(null);
  const [addressErrors, setAddressErrors] = useState<Record<string, string> | null>(null);
  const [phase, setPhase] = useState<PaymentPhase>({ kind: "ready" });
  const [payError, setPayError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [final, setFinal] = useState<FinalTotals | null>(null);
  const [coupon, setCoupon] = useState<AppliedCoupon | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);

  // Adım geçişinde odak yeni adımın başlığına taşınır (ilk yüklemede değil).
  const previousStep = useRef<Step>(1);
  useEffect(() => {
    if (previousStep.current !== step) document.getElementById(`adim-${step}`)?.focus();
    previousStep.current = step;
  }, [step]);

  // Kupon, sepet tutarı değişince (fiyat güncellendi, adet kısıldı) sunucuda yeniden hesaplanır.
  const quoted = coupon && coupon.subtotalMinor === view.subtotalMinor ? coupon : null;
  const requoted = useRef<string | null>(null);
  useEffect(() => {
    if (!coupon || view.pending || coupon.subtotalMinor === view.subtotalMinor || lines.length === 0) return;
    // Aynı (kod, tutar) için tek yeniden hesap: sunucu tutarı hiç eşleşmezse döngüye girme.
    const key = `${coupon.code}|${view.subtotalMinor}`;
    if (requoted.current === key) return;
    requoted.current = key;
    let cancelled = false;
    let done = false;
    void quoteCoupon(coupon.code, lines).then((result) => {
      done = true;
      if (cancelled) return;
      if (result.ok) setCoupon(result.coupon);
      else {
        setCoupon(null);
        setCouponError(result.message);
      }
    });
    return () => {
      cancelled = true;
      if (!done) requoted.current = null; // yarıda kesildi: sonraki geçişte yeniden dene
    };
  }, [coupon, view.pending, view.subtotalMinor, lines]);

  const resetPayment = useCallback(() => {
    setPhase({ kind: "ready" });
    setPayError(null);
    setFinal(null);
  }, []);

  const goTo = useCallback(
    (target: Step) => {
      resetPayment();
      setStep(target);
    },
    [resetPayment],
  );

  const subtotalMinor = view.subtotalMinor;
  const discountMinor = quoted?.discountMinor ?? 0;
  const shippingMinor = quoted ? quoted.shippingMinor : shippingFor(subtotalMinor);
  // Tek kargo seçeneği: Adım 2 açılınca ücret panele yansır (Adım 1'de "Sonraki adımda").
  const shippingKnown = step >= 2 || final !== null;
  const display: FinalTotals = final ?? {
    subtotalMinor,
    discountMinor,
    shippingMinor,
    totalMinor: subtotalMinor - discountMinor + (shippingKnown ? shippingMinor : 0),
  };

  const items: SummaryItem[] = view.rows.map((row) => {
    const priced = row.priced;
    const variant = [priced?.colorName, priced?.sizeLabel].filter(Boolean).join(" / ");
    return {
      key: row.key,
      imageUrl: priced?.image?.url ?? null,
      name: priced?.name ?? "Ürün yükleniyor",
      variant: priced?.isUpsell ? `${variant} · %${priced.upsellDiscountPct} indirimli` : variant,
      qty: priced?.qty ?? row.line.qty,
      lineTotalMinor: priced?.lineTotalMinor ?? 0,
      loading: !priced,
      notice: row.notice ? NOTICE_TEXT[row.notice] : null,
    };
  });

  async function startPayment() {
    if (!address) return;
    setPhase({ kind: "creating" });
    setPayError(null);
    setCouponError(null);
    setNotice(null);

    let result: Awaited<ReturnType<typeof createCheckoutSessionAction>>;
    try {
      result = await createCheckoutSessionAction(
        buildSessionPayload({ lines: useCart.getState().lines, step: address, couponCode: quoted?.code ?? coupon?.code ?? null }),
      );
    } catch {
      setPhase({ kind: "ready" });
      setPayError("Ödeme başlatılamadı. Bağlantınızı kontrol edip tekrar deneyin.");
      return;
    }

    if (result.ok) {
      setFinal(result.totals);
      setPhase({ kind: "form", content: result.checkoutFormContent, orderNumber: result.orderNumber, demo: result.demo });
      return;
    }

    setPhase({ kind: "ready" });
    switch (result.code) {
      case "INVALID_INPUT": {
        const fields = result.fieldErrors ?? {};
        const agreement = fields.acceptTerms ?? fields.acceptPreInfo;
        const addressPart = Object.fromEntries(
          Object.entries(fields).filter(([key]) => key === "email" || key.startsWith("address.")),
        );
        if (Object.keys(addressPart).length > 0) {
          setAddressErrors(addressPart);
          setStep(1);
          setNotice("Adres bilgilerinizde düzeltilmesi gereken alanlar var.");
        } else {
          setPayError(agreement ?? result.message);
        }
        break;
      }
      case "RATE_LIMITED":
        setPayError(
          result.retryAfterSeconds
            ? `${result.message} (yaklaşık ${result.retryAfterSeconds} saniye)`
            : result.message,
        );
        break;
      case "CART_CHANGED": {
        // Güncel fiyatlama store'a işlenir; satır düzeltmeleri/uyarılar `refreshPrice` ile gelir.
        if (result.cart) useCart.setState({ priced: result.cart, pricedFor: "" });
        void useCart.getState().refreshPrice();
        setCoupon(null);
        setNotice(result.message);
        break;
      }
      case "COUPON_INVALID":
        setCoupon(null);
        setCouponError(result.fieldErrors?.couponCode ?? result.message);
        setPayError(result.message);
        break;
      case "PAYMENT_UNAVAILABLE":
        setPayError(result.message);
        break;
    }
  }

  const stepStatus = (index: Step): StepStatus => (step === index ? "active" : step > index ? "done" : "upcoming");

  const addressSummary = useMemo(() => {
    if (!address) return null;
    const a = address.address;
    return (
      <address className="not-italic">
        <span className="block font-medium text-co-primary">
          {a.firstName} {a.lastName}
        </span>
        <span className="block">
          {a.line1}
          {a.line2 ? `, ${a.line2}` : ""}
        </span>
        <span className="block">
          {a.postalCode} {a.district} / {a.city}
        </span>
        <span className="block">+90 {formatNationalPhone(a.phone)}</span>
        {address.email ? <span className="block">{address.email}</span> : null}
      </address>
    );
  }, [address]);

  const totalText = view.rows.some((row) => !row.priced) ? "…" : formatTRY(display.totalMinor);

  const panel = (
    <OrderSummaryPanel
      items={items}
      subtotalMinor={display.subtotalMinor}
      shipping={shippingKnown ? { state: "known", minor: display.shippingMinor } : { state: "pending" }}
      discountMinor={display.discountMinor}
      discountCode={quoted?.code ?? null}
      totalMinor={display.totalMinor}
      busy={view.pending}
      loading={view.rows.some((row) => !row.priced)}
    />
  );

  if (!view.hydrated || view.empty) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Loading label={view.empty ? "Sepet sayfasına yönlendiriliyorsunuz" : "Yükleniyor"} />
      </div>
    );
  }

  const blocked = view.blocked;
  const loadFailed = view.status === "error" && !view.rows.some((row) => row.priced);

  const main = (
    <>
      {notice ? (
        <p role="alert" className="mb-6 rounded-co border border-danger px-4 py-3 text-13 font-medium text-co-danger">
          {notice}
        </p>
      ) : null}

      {blocked ? (
        <div role="alert" className="flex flex-col gap-4">
          <p className="text-15 font-medium text-co-danger">
            Sepetinizde tükenen ürün var. Ödemeye devam etmek için sepetinizi düzenleyin.
          </p>
          <ButtonLink variant="checkout" href="/sepet">
            Sepete dön
          </ButtonLink>
        </div>
      ) : loadFailed ? (
        <div role="alert" className="flex flex-col gap-4">
          <p className="text-15 font-medium text-co-danger">Sepet bilgileri alınamadı.</p>
          <button
            type="button"
            className="min-h-hit self-start font-medium underline underline-offset-4"
            onClick={() => void useCart.getState().refreshPrice()}
          >
            Tekrar dene
          </button>
        </div>
      ) : (
        <>
          <CouponBox
            lines={lines}
            applied={quoted}
            externalError={couponError}
            disabled={phase.kind !== "ready"}
            onApplied={(next) => {
              setCoupon(next);
              setCouponError(null);
            }}
            onRemoved={() => {
              setCoupon(null);
              setCouponError(null);
            }}
          />

          <StepSection
            index={1}
            title="Adres"
            status={stepStatus(1)}
            summary={addressSummary}
            onEdit={() => goTo(1)}
          >
            <AddressStep
              user={user}
              savedAddresses={addresses}
              initial={address}
              serverErrors={addressErrors}
              onComplete={(result) => {
                setAddress(result);
                setAddressErrors(null);
                setNotice(null);
                goTo(2);
              }}
            />
          </StepSection>

          <StepSection
            index={2}
            title="Kargo"
            status={stepStatus(2)}
            summary={
              <span>
                Standart Kargo · {shippingMinor === 0 ? "Ücretsiz" : formatTRY(shippingMinor)}
              </span>
            }
            onEdit={() => goTo(2)}
          >
            <ShippingStep shippingMinor={shippingMinor} onContinue={() => goTo(3)} />
          </StepSection>

          <StepSection index={3} title="Ödeme" status={stepStatus(3)}>
            <PaymentStep phase={phase} error={payError} onStart={() => void startPayment()} />
          </StepSection>
        </>
      )}
    </>
  );

  return (
    <CheckoutShell
      main={<>
        <h1 className="sr-only">Ödeme</h1>
        {main}
      </>}
      aside={<SummaryToggle total={totalText}>{panel}</SummaryToggle>}
    />
  );
}
