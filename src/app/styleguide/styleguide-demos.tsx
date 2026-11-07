"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";

/** Çekmece demosu: açıkken Tab/Shift+Tab odak tuzağı, Esc ve örtü tıklaması kapatır. */
export function DrawerDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="accent" className="max-w-xs" onClick={() => setOpen(true)}>
        Çekmeceyi aç
      </Button>
      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title="Sepetim ( 1 )"
        footer={
          <>
            <div className="flex h-btn-drawer items-center justify-center bg-drawer-bar text-sm font-bold uppercase">
              Ödeme adımına git
            </div>
            <div className="flex items-center justify-between bg-header px-4 py-3 text-fg">
              <div>
                <p className="text-sm">Toplam</p>
                <p className="font-bold">₺ 1,249.00</p>
              </div>
              <Button variant="cta-text" className="text-fg">
                Sepete git
              </Button>
            </div>
          </>
        }
      >
        <p className="py-4 text-sm">
          Örnek içerik. Esc, ✕ ya da örtüye tıklayarak kapat. Arka plan kaydırılamaz.
        </p>
        <Button variant="drawer" onClick={() => setOpen(false)}>
          Alışverişe başla
        </Button>
        <div className="h-[200vh]" aria-hidden="true" />
      </Drawer>
    </>
  );
}
