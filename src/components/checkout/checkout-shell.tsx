import type { ReactNode } from "react";

type CheckoutShellProps = {
  /** Sol sütun: işlem adımları ya da sonuç içeriği. */
  main: ReactNode;
  /** Sağ sütun: sipariş özeti (`--color-co-panel`). */
  aside: ReactNode;
};

/**
 * İki sütun (wf-09): sol işlem ≈ 493 px içerik (x=20–513), sağ özet paneli `#f7f7f9` (x=577'den).
 * < 1024'te özet çubuğu üstte, işlem altta (DOM sırası: özet önce). Sağ yarının tam boy zemini
 * degrade ile verilir; sağ içerik `sticky`.
 */
export function CheckoutShell({ main, aside }: CheckoutShellProps) {
  return (
    <div className="grid flex-1 lg:grid-cols-2 lg:bg-[linear-gradient(to_right,var(--color-co-bg)_50%,var(--color-co-panel)_50%)]">
      <div className="border-b border-line bg-co-panel lg:col-start-2 lg:row-start-1 lg:border-b-0 lg:bg-transparent">
        <div className="mr-auto w-full max-w-(--container-co-col) lg:sticky lg:top-0 lg:pr-5 lg:pl-16">{aside}</div>
      </div>
      <div className="lg:col-start-1 lg:row-start-1">
        <div className="ml-auto w-full max-w-(--container-co-col) px-5 pt-8 pb-16 lg:pr-16 lg:pl-5">{main}</div>
      </div>
    </div>
  );
}
