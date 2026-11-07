import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";

/**
 * Mağaza çerçevesi: Header + içerik + Footer.
 * Kayan beyaz şeritler yalnızca ana sayfadadır (Faz 5) — buraya konmaz.
 */
export default function ShopLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <a
        href="#icerik"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-(--z-toast) focus:bg-fg focus:px-4 focus:py-2 focus:text-header"
      >
        İçeriğe geç
      </a>
      <Header />
      <main id="icerik">{children}</main>
      <Footer />
    </>
  );
}
