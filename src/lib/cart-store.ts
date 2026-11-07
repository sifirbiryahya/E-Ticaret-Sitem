"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { addLine, type CartLine } from "@/lib/cart";

type CartState = {
  lines: CartLine[];
  drawerOpen: boolean;
  /** Varyantları ekler (çapraz satış için birden çok). Çekmeceyi açar. */
  add: (items: ReadonlyArray<{ variantId: string; qty?: number }>, options?: { openDrawer?: boolean }) => void;
  openDrawer: () => void;
  closeDrawer: () => void;
};

/**
 * Faz 7 geçici sepet store'u. `skipHydration`: SSR çıktısıyla uyumsuzluk olmasın diye
 * localStorage'dan okuma `HeaderActions` içinde mount sonrası yapılır (`useCart.persist.rehydrate()`).
 * Faz 8 bu store'u genişletir (adet değiştirme/silme, sunucu fiyat doğrulaması).
 */
export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      drawerOpen: false,
      add: (items, options) =>
        set((state) => ({
          lines: items.reduce((acc, item) => addLine(acc, item.variantId, item.qty ?? 1), state.lines),
          drawerOpen: options?.openDrawer === false ? state.drawerOpen : true,
        })),
      openDrawer: () => set({ drawerOpen: true }),
      closeDrawer: () => set({ drawerOpen: false }),
    }),
    {
      name: "cart-v1",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ lines: state.lines }),
      skipHydration: true,
    },
  ),
);
