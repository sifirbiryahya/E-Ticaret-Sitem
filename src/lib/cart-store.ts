"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import {
  addLines,
  clearLines,
  countItems,
  lineKey,
  linesSignature,
  removeLine,
  replaceVariant,
  sanitizeLines,
  setQty,
  type CartLine,
  type CartLineInput,
} from "@/lib/cart";
import type { CartPriceDTO } from "@/server/dto";

export const CART_STORAGE_KEY = "cart-v1";

export type PriceStatus = "idle" | "loading" | "ready" | "error";
export type CartNotice = "PRICE_CHANGED" | "QTY_REDUCED";

type CartState = {
  lines: CartLine[];
  drawerOpen: boolean;
  /** Çekmece "ürün eklendi" ile açıldı (ekran okuyucuya "Sepete eklendi" duyurusu için). */
  justAdded: boolean;
  /** Son sunucu cevabı (kalıcı değil). Tutarlar yalnız buradan okunur, localStorage'dan değil. */
  priced: CartPriceDTO | null;
  /** `priced` hangi satır imzası için hesaplandı (güncel mi diye karşılaştırılır). */
  pricedFor: string;
  priceStatus: PriceStatus;
  /** Sunucu doğrulamasının düzelttiği satırlar (fiyat değişti / adet kısıldı); kullanıcı kapatana dek görünür. */
  notices: Record<string, CartNotice>;

  add: (items: readonly CartLineInput[], options?: { openDrawer?: boolean }) => void;
  remove: (variantId: string, upsellOf?: string) => void;
  setQty: (variantId: string, qty: number, upsellOf?: string) => void;
  replaceVariant: (fromVariantId: string, toVariantId: string, upsellOf?: string) => void;
  clear: () => void;
  openDrawer: () => void;
  closeDrawer: () => void;
  dismissNotices: () => void;
  /** `/api/cart/price` ile fiyat/stok doğrular; yeni çağrı öncekini iptal eder. */
  refreshPrice: () => Promise<void>;
};

let inflight: AbortController | null = null;

/**
 * Sepet store'u. Yalnızca `{variantId, qty, upsellOf?, seenPriceMinor?}` saklanır (persist, sürüm 2).
 * `skipHydration`: SSR çıktısıyla uyumsuzluk olmasın diye localStorage'dan okuma `HeaderActions`
 * içinde mount sonrası yapılır (`useCart.persist.rehydrate()`). Elle değiştirilmiş veri
 * `sanitizeLines` ile süzülür; fiyat/stok her zaman sunucudan gelir.
 */
export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      lines: [],
      drawerOpen: false,
      justAdded: false,
      priced: null,
      pricedFor: "",
      priceStatus: "idle",
      notices: {},

      add: (items, options) =>
        set((state) => {
          const open = options?.openDrawer !== false;
          return {
            lines: addLines(state.lines, items),
            drawerOpen: open ? true : state.drawerOpen,
            justAdded: open ? true : state.justAdded,
          };
        }),
      remove: (variantId, upsellOf) =>
        set((state) => ({ lines: removeLine(state.lines, variantId, upsellOf) })),
      setQty: (variantId, qty, upsellOf) =>
        set((state) => {
          const stock = state.priced?.lines.find(
            (line) => lineKey(line) === lineKey({ variantId, upsellOf }),
          )?.stock;
          return { lines: setQty(state.lines, variantId, qty, { upsellOf, stock }) };
        }),
      replaceVariant: (fromVariantId, toVariantId, upsellOf) =>
        set((state) => ({ lines: replaceVariant(state.lines, fromVariantId, toVariantId, upsellOf) })),
      clear: () =>
        set({ lines: clearLines(), priced: null, pricedFor: "", priceStatus: "idle", notices: {} }),
      openDrawer: () => set({ drawerOpen: true, justAdded: false }),
      closeDrawer: () => set({ drawerOpen: false, justAdded: false, notices: {} }),
      dismissNotices: () => set({ notices: {} }),

      refreshPrice: async () => {
        inflight?.abort();
        const { lines } = get();
        if (lines.length === 0) {
          set({ priced: null, pricedFor: "", priceStatus: "ready", notices: {} });
          return;
        }

        const controller = new AbortController();
        inflight = controller;
        const sent = linesSignature(lines);
        set({ priceStatus: "loading" });

        try {
          const response = await fetch("/api/cart/price", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ lines }),
            signal: controller.signal,
          });
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          const priced = (await response.json()) as CartPriceDTO;

          // Bu arada sepet değiştiyse cevap eskidir; yeni istek zaten yolda.
          if (linesSignature(get().lines) !== sent) return;

          const notices: Record<string, CartNotice> = { ...get().notices };
          const byKey = new Map(priced.lines.map((line) => [lineKey(line), line]));
          const gone = new Set(priced.unavailable.map((entry) => lineKey(entry)));

          const nextLines = get()
            .lines.filter((line) => !gone.has(lineKey(line)))
            .map((line) => {
              const result = byKey.get(lineKey(line));
              if (!result) return line;
              let next = line;
              if (result.issue === "QTY_REDUCED") {
                notices[lineKey(line)] = "QTY_REDUCED";
                next = { ...next, qty: result.qty };
              }
              if (result.issue === "PRICE_CHANGED") notices[lineKey(line)] = "PRICE_CHANGED";
              // Fiyat anlık görüntüsü güncel fiyata çekilir; uyarı `notices` ile kalıcı gösterilir.
              if (result.issue !== "OUT_OF_STOCK" && next.seenPriceMinor !== result.unitPriceMinor) {
                next = { ...next, seenPriceMinor: result.unitPriceMinor };
              }
              return next;
            });

          set({
            priced,
            pricedFor: linesSignature(nextLines),
            priceStatus: "ready",
            notices,
            lines: nextLines,
          });
        } catch (error) {
          if (error instanceof DOMException && error.name === "AbortError") return;
          set({ priceStatus: "error" });
        } finally {
          if (inflight === controller) inflight = null;
        }
      },
    }),
    {
      name: CART_STORAGE_KEY,
      version: 2,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ lines: state.lines }),
      // v0/v1 (Faz 7) satırları `{variantId, qty}`; v2 alanları isteğe bağlı → aynen geçer.
      migrate: (persisted) => ({
        lines: sanitizeLines((persisted as { lines?: unknown } | null)?.lines),
      }),
      merge: (persisted, current) => ({
        ...current,
        lines: sanitizeLines((persisted as { lines?: unknown } | null)?.lines),
      }),
      skipHydration: true,
    },
  ),
);

/** Rozet/başlık sayısı (istemci satırlarından; çekmece başlığı sunucu cevabı gelince düzelir). */
export const selectCount = (state: Pick<CartState, "lines">): number => countItems(state.lines);
