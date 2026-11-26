import { CookieConsent } from "@/components/layout/cookie-consent";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";

/**
 * Mağaza çerçevesi: Header + içerik + Footer. `(shop)` düzeni ve kök `not-found` (eşleşmeyen
 * adresler route grubunun dışında render edilir) ortak kullanır.
 * Kayan beyaz şeritler yalnızca ana sayfadadır (Faz 5) — buraya konmaz.
 */
export function ShopFrame({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <a
        href="#icerik"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-(--z-toast) focus:bg-fg focus:px-4 focus:py-2 focus:text-header"
      >
        İçeriğe geç
      </a>
      {/* DOM'da başta (fixed → görsel konum değişmez): klavye kullanıcısı banta sayfayı gezmeden ulaşır. */}
      <CookieConsent />
      <Header />
      <main id="icerik" tabIndex={-1} className="outline-none">
        {children}
      </main>
      <Footer />
    </>
  );
}
