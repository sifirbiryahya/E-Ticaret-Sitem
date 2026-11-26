"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { CartBagIcon, Icon } from "@/components/icons";
import { IconButton, iconButtonVariants } from "@/components/ui/icon-button";
import { CART_STORAGE_KEY, selectCount, useCart } from "@/lib/cart-store";
import { cn } from "@/lib/utils";

// Panel ve çekmece ilk açılışta yüklenir (ilk boyama JS bütçesini şişirmez).
const SearchPanel = dynamic(() => import("./search-panel").then((module) => module.SearchPanel), {
  ssr: false,
});
const loadCartDrawer = () => import("@/components/shop/cart/cart-drawer").then((module) => module.CartDrawer);
const CartDrawer = dynamic(loadCartDrawer, { ssr: false });

/**
 * Header sağ ikonları: arama (panel açar/kapar), kullanıcı (her zaman `/giris`; geçerli oturum varsa
 * o sayfa `/hesabim`'e yönlendirir → header oturum okumaz, vitrin sayfaları ISR/önbellekte kalır),
 * sepet (çekmeceyi açar; rozet gerçek adet toplamıdır).
 */
export function HeaderActions() {
  const openCart = useCart((state) => state.openDrawer);
  const cartOpen = useCart((state) => state.drawerOpen);
  const count = useCart(selectCount);
  const [searchOpen, setSearchOpen] = useState(false);
  const [drawerLoaded, setDrawerLoaded] = useState(false);
  const searchButtonRef = useRef<HTMLButtonElement>(null);

  // Çekmece ilk kez açıldığında (her yerden: PDP "Sepete ekle" dahil) bileşen yüklenir ve bağlı kalır.
  if (cartOpen && !drawerLoaded) setDrawerLoaded(true);

  // localStorage'daki sepet mount sonrası yüklenir (SSR çıktısıyla uyumsuzluk olmasın);
  // başka sekmede sepet değişince (`storage` olayı) yeniden okunur → sekmeler arası tutarlılık.
  useEffect(() => {
    void useCart.persist.rehydrate();
    function onStorage(event: StorageEvent) {
      if (event.key === CART_STORAGE_KEY || event.key === null) void useCart.persist.rehydrate();
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const closeSearch = useCallback(() => {
    setSearchOpen(false);
    searchButtonRef.current?.focus();
  }, []);

  // -mr-2 = header'ın sağ iç boşluğu (px-2 / lg:pr-2): sepet düğmesi kenara yaslanır ama taşmaz (rozet kırpılmaz).
  return (
    <div className="-mr-2 ml-auto flex items-center lg:ml-0">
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
      <IconButton
        aria-label={`Sepet ${count}`}
        aria-haspopup="dialog"
        onClick={openCart}
        onPointerEnter={() => void loadCartDrawer()}
        onFocus={() => void loadCartDrawer()}
      >
        <CartBagIcon count={count} />
      </IconButton>

      {drawerLoaded ? <CartDrawer /> : null}
    </div>
  );
}
