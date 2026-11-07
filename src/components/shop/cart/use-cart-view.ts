"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { countItems, lineKey, linesSignature, type CartLine } from "@/lib/cart";
import { useCart, type CartNotice, type PriceStatus } from "@/lib/cart-store";
import type { PricedLineDTO } from "@/server/dto";

export type CartRowNotice = CartNotice | "OUT_OF_STOCK";

export type CartRow = {
  key: string;
  line: CartLine;
  /** Sunucu verisi gelene dek null (iskelet çizilir). */
  priced: PricedLineDTO | null;
  notice: CartRowNotice | null;
};

/** localStorage'dan okuma tamamlandı mı? (Boş durum, yükleme bitmeden çizilmesin.) */
export function useCartHydrated(): boolean {
  return useSyncExternalStore(
    (onChange) => useCart.persist.onFinishHydration(onChange),
    () => useCart.persist.hasHydrated(),
    () => false,
  );
}

const DEBOUNCE_MS = 200;

/**
 * Sunucu fiyat/stok doğrulamasını yönetir. `enabled` açıldığında hemen, sonra satırlar değiştikçe
 * (200 ms debounce) `/api/cart/price` çağrılır. Çekmece yalnız açıkken, `/sepet` her zaman çağırır.
 */
export function useCartPricing(enabled: boolean): void {
  const hydrated = useCartHydrated();
  const signature = useCart((state) => linesSignature(state.lines));
  const requested = useRef<string | null>(null);

  // Açılış: bayat veriyle çizmemek için her açılışta bir kez doğrula.
  useEffect(() => {
    if (!enabled || !hydrated) {
      requested.current = null;
      return;
    }
    requested.current = linesSignature(useCart.getState().lines);
    void useCart.getState().refreshPrice();
  }, [enabled, hydrated]);

  // Satırlar değişince (adet, silme, düzenle, başka sekme).
  useEffect(() => {
    if (!enabled || !hydrated || requested.current === signature) return;
    const timer = window.setTimeout(() => {
      requested.current = signature;
      void useCart.getState().refreshPrice();
    }, DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [enabled, hydrated, signature]);
}

export type CartView = {
  hydrated: boolean;
  rows: CartRow[];
  /** Tutar satır sunucu verisinden; güncel cevap yoksa eldeki sunucu fiyatlarından tahmin (`aria-busy`). */
  subtotalMinor: number;
  itemCount: number;
  badgeCount: number;
  status: PriceStatus;
  /** Sunucu cevabı henüz yok / güncel değil. */
  pending: boolean;
  blocked: boolean;
  empty: boolean;
};

/** Satırlar + sunucu verisi birleşimi; çekmece ve `/sepet` aynı görünümü kullanır. */
export function useCartView(): CartView {
  const hydrated = useCartHydrated();
  const lines = useCart((state) => state.lines);
  const priced = useCart((state) => state.priced);
  const pricedFor = useCart((state) => state.pricedFor);
  const status = useCart((state) => state.priceStatus);
  const notices = useCart((state) => state.notices);

  const byKey = new Map((priced?.lines ?? []).map((line) => [lineKey(line), line]));
  const rows: CartRow[] = lines.map((line) => {
    const key = lineKey(line);
    const row = byKey.get(key) ?? null;
    const notice: CartRowNotice | null =
      row?.issue === "OUT_OF_STOCK" ? "OUT_OF_STOCK" : (notices[key] ?? null);
    return { key, line, priced: row, notice };
  });

  const fresh = pricedFor === linesSignature(lines);
  const purchasable = rows.filter((row) => row.priced && row.notice !== "OUT_OF_STOCK");
  const estimate = purchasable.reduce(
    (sum, row) => sum + (row.priced?.unitPriceMinor ?? 0) * row.line.qty,
    0,
  );

  return {
    hydrated,
    rows,
    subtotalMinor: fresh && priced ? priced.subtotalMinor : estimate,
    itemCount: purchasable.reduce((sum, row) => sum + row.line.qty, 0),
    badgeCount: countItems(lines),
    status,
    pending: lines.length > 0 && (!fresh || status === "loading"),
    blocked: rows.some((row) => row.notice === "OUT_OF_STOCK"),
    empty: hydrated && lines.length === 0,
  };
}
