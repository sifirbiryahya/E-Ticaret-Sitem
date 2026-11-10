import type { ReactNode } from "react";
import { Icon } from "@/components/icons";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ResultMarkProps = { tone: "success" | "error" };

/** Sonuç dairesi: ✔ (başarı) ya da ✕ (hata). Dekoratif; durum başlıkta yazılıdır. */
export function ResultMark({ tone }: ResultMarkProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex size-14 items-center justify-center rounded-pill text-fg",
        tone === "success" ? "bg-co-primary" : "bg-danger",
      )}
    >
      <Icon name={tone === "success" ? "check" : "close"} className="size-7" />
    </span>
  );
}

/** Sonuç sayfaları için ortalı tek sütun (hata sayfası). */
export function ResultCard({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center px-5 py-16 text-center">{children}</div>
  );
}

type PaymentFailedViewProps = {
  message: string;
  orderNumber?: string | null;
};

/** Ödeme başarısız görünümü: hata sayfası ve teşekkür sayfası (başarısız ödeme) ortak kullanır. Koyu "Tekrar Dene". */
export function PaymentFailedView({ message, orderNumber }: PaymentFailedViewProps) {
  return (
    <ResultCard>
      <ResultMark tone="error" />
      <h1 className="mt-6 text-28 font-semibold">Ödeme tamamlanamadı</h1>
      {orderNumber ? <p className="mt-2 text-15 text-co-subtle">Sipariş no: {orderNumber}</p> : null}
      <p role="alert" className="mt-4 text-15">
        {message}
      </p>
      <div className="mt-8 flex w-full max-w-sm flex-col gap-3">
        <ButtonLink variant="checkout" href="/odeme">
          Tekrar Dene
        </ButtonLink>
        <ButtonLink variant="checkout" href="/sepet" className="border border-line bg-co-bg text-co-primary">
          Sepete dön
        </ButtonLink>
      </div>
    </ResultCard>
  );
}
