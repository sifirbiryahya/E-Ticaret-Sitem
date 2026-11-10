import { Logo } from "@/components/layout/logo";

/**
 * Ödeme çerçevesi (wf-09, ref 11): AÇIK tema, header/footer/mega menü YOK. Yalnız üstte küçük logo
 * (ana sayfaya bağlantı) ve "İçeriğe geç" bağlantısı. `data-surface="light"` odak halkasını koyulaştırır;
 * kök `body` koyu kalır, bu sarmalayıcı tam sayfayı açık zeminle kaplar.
 */
export default function CheckoutLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div data-surface="light" className="flex min-h-dvh flex-col bg-co-bg text-co-primary">
      <a
        href="#icerik"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-(--z-toast) focus:bg-co-primary focus:px-4 focus:py-2 focus:text-fg"
      >
        İçeriğe geç
      </a>
      <header className="flex h-co-header shrink-0 items-center border-b border-line px-5 lg:px-8">
        {/* Wordmark beyaz çizilir (koyu tema); açık zeminde `invert` ile koyulaşır. */}
        <Logo className="h-7 invert" />
      </header>
      <main id="icerik" className="flex flex-1 flex-col">{children}</main>
    </div>
  );
}
