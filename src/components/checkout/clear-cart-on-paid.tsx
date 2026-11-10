"use client";

import { useEffect } from "react";
import { useCart } from "@/lib/cart-store";

/**
 * Teşekkür sayfasında (YALNIZ sunucunun doğruladığı `PAID` siparişte render edilir) sepeti boşaltır.
 * Store `skipHydration` olduğundan önce localStorage okunur; yoksa boş durum eski satırların üstüne yazılmaz.
 */
export function ClearCartOnPaid() {
  useEffect(() => {
    void Promise.resolve(useCart.persist.rehydrate()).then(() => useCart.getState().clear());
  }, []);
  return null;
}
