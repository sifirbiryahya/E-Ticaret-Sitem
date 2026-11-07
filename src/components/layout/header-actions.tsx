"use client";

import { useState } from "react";
import Link from "next/link";
import { CartBagIcon, CartFilledIcon, Icon } from "@/components/icons";
import { ButtonLink } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { IconButton, iconButtonVariants } from "@/components/ui/icon-button";
import { cn } from "@/lib/utils";

/**
 * Header sağ ikonları: arama (şimdilik inert — Faz 6), kullanıcı (`/giris`; girişliyse `/hesabim` Faz 9),
 * sepet (boş çekmeceyi açar; gerçek veri Faz 8).
 */
export function HeaderActions() {
  const [cartOpen, setCartOpen] = useState(false);
  const count = 0;

  return (
    <div className="-mr-2.5 ml-auto flex items-center lg:ml-0">
      <IconButton aria-label="Ara">
        <Icon name="search" />
      </IconButton>
      <Link
        href="/giris"
        aria-label="Hesabım"
        className={cn(iconButtonVariants(), "hidden lg:inline-flex")}
      >
        <Icon name="user" />
      </Link>
      <IconButton
        aria-label={`Sepet (${count} ürün)`}
        aria-haspopup="dialog"
        onClick={() => setCartOpen(true)}
      >
        <CartBagIcon count={count} />
      </IconButton>

      <Drawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        title={`Sepetim ( ${count} )`}
      >
        <div className="flex flex-col items-center pt-7">
          <CartFilledIcon className="h-[134px] w-[150px] text-drawer-icon" />
          <p className="sr-only">Sepetiniz boş</p>
          <div className="mt-7 w-full border-t border-drawer-line pt-6">
            <ButtonLink
              variant="drawer"
              href="/"
              onClick={() => setCartOpen(false)}
            >
              Alışverişe başla
            </ButtonLink>
          </div>
        </div>
      </Drawer>
    </div>
  );
}
