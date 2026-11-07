"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { CartBagIcon, CartFilledIcon, Icon } from "@/components/icons";
import { ButtonLink } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { IconButton, iconButtonVariants } from "@/components/ui/icon-button";
import { countItems } from "@/lib/cart";
import { useCart } from "@/lib/cart-store";
import { cn } from "@/lib/utils";

// Panel ilk açılışta yüklenir (ilk boyama JS bütçesini şişirmez).
const SearchPanel = dynamic(() => import("./search-panel").then((module) => module.SearchPanel), {
  ssr: false,
});

/**
 * Header sağ ikonları: arama (panel açar/kapar), kullanıcı (`/giris`; girişliyse `/hesabim` Faz 9),
 * sepet (boş çekmeceyi açar; gerçek veri Faz 8).
 */
export function HeaderActions() {
  const cartOpen = useCart((state) => state.drawerOpen);
  const openCart = useCart((state) => state.openDrawer);
  const closeCart = useCart((state) => state.closeDrawer);
  const count = useCart((state) => countItems(state.lines));
  const [searchOpen, setSearchOpen] = useState(false);
  const searchButtonRef = useRef<HTMLButtonElement>(null);

  // localStorage'daki sepet mount sonrası yüklenir (SSR çıktısıyla uyumsuzluk olmasın).
  useEffect(() => {
    void useCart.persist.rehydrate();
  }, []);

  const closeSearch = useCallback(() => {
    setSearchOpen(false);
    searchButtonRef.current?.focus();
  }, []);

  return (
    <div className="-mr-2.5 ml-auto flex items-center lg:ml-0">
      <IconButton
        ref={searchButtonRef}
        aria-label={searchOpen ? "Aramayı kapat" : "Ara"}
        aria-expanded={searchOpen}
        aria-haspopup="dialog"
        onClick={() => setSearchOpen((open) => !open)}
      >
        <Icon name={searchOpen ? "close" : "search"} />
      </IconButton>
      {searchOpen ? <SearchPanel onClose={closeSearch} /> : null}
      <Link
        href="/giris"
        aria-label="Hesabım"
        className={cn(iconButtonVariants(), "hidden lg:inline-flex")}
      >
        <Icon name="user" />
      </Link>
      <IconButton aria-label={`Sepet ${count}`} aria-haspopup="dialog" onClick={openCart}>
        <CartBagIcon count={count} />
      </IconButton>

      <Drawer open={cartOpen} onClose={closeCart} title={`Sepetim ( ${count} )`}>
        <div className="flex flex-col items-center pt-7">
          <CartFilledIcon className="h-[134px] w-[150px] text-drawer-icon" />
          <p className={count > 0 ? "mt-4 text-center text-15 font-semibold" : "sr-only"}>
            {count > 0 ? `Sepetinizde ${count} ürün var` : "Sepetiniz boş"}
          </p>
          <div className="mt-7 w-full border-t border-drawer-line pt-6">
            <ButtonLink variant="drawer" href="/" onClick={closeCart}>
              {count > 0 ? "Alışverişe devam et" : "Alışverişe başla"}
            </ButtonLink>
          </div>
        </div>
      </Drawer>
    </div>
  );
}
