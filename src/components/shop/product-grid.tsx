"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loading } from "@/components/ui/spinner";
import { mergeUnique, serializeListingParams, type ListingState } from "@/lib/listing";
import { cn } from "@/lib/utils";
import type { ProductCardDTO, ProductListDTO } from "@/server/dto";
import { ListingCard, type ListingImageAspect, type ListingLayout } from "./listing-card";

type ProductGridProps = {
  initialItems: ProductCardDTO[];
  initialCursor: string | null;
  /** Sunucunun bastığı sayfa adedi (`?sayfa=`); sonraki yüklemeler buradan devam eder. */
  initialPage: number;
  scope: { kategori?: string; koleksiyon?: string };
  state: ListingState;
  layout: ListingLayout;
  imageAspect: ListingImageAspect;
};

/** Sütun düzeni: sidebar 2/3/4 · wide 2/3/4/5 (≥1440); boşluklar DESIGN-SYSTEM §3. */
const GRID_CLASS: Record<ListingLayout, string> = {
  SIDEBAR: "grid-cols-2 gap-x-3 gap-y-4 md:grid-cols-3 md:gap-x-4 lg:grid-cols-4",
  WIDE: "grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4 wide:grid-cols-5",
};

/**
 * Ürün ızgarası + sonsuz kaydırma (PAGES-SPEC L4): IntersectionObserver, imleç tabanlı,
 * yükleme kilidi (çift istek yok), `id` ile tekilleştirme, hata → "Tekrar dene".
 * Her yüklemede `?sayfa=n` `history.replaceState` ile güncellenir → geri tuşunda sunucu aynı
 * kadar ürünü yeniden basar ve tarayıcı scroll konumunu geri yükler.
 * Filtre/sıralama değişince üst bileşen `key` ile bu bileşeni sıfırlar.
 */
export function ProductGrid({
  initialItems,
  initialCursor,
  initialPage,
  scope,
  state,
  layout,
  imageAspect,
}: ProductGridProps) {
  const [items, setItems] = useState(initialItems);
  const [cursor, setCursor] = useState(initialCursor);
  const [page, setPage] = useState(initialPage);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const lockRef = useRef(false);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const loadMore = useCallback(async () => {
    if (lockRef.current || !cursor) return;
    lockRef.current = true;
    setLoading(true);
    setFailed(false);
    try {
      const base = serializeListingParams({
        q: state.q,
        sizes: state.sizes,
        colors: state.colors,
        sort: state.sort,
      });
      const params = new URLSearchParams(base);
      if (scope.kategori) params.set("kategori", scope.kategori);
      if (scope.koleksiyon) params.set("koleksiyon", scope.koleksiyon);
      params.set("imlec", cursor);

      const response = await fetch(`/api/urunler?${params.toString()}`);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = (await response.json()) as ProductListDTO;

      setItems((current) => mergeUnique(current, data.items));
      setCursor(data.nextCursor);
      const nextPage = page + 1;
      setPage(nextPage);

      const url = new URL(window.location.href);
      url.searchParams.set("sayfa", String(Math.min(nextPage, 10)));
      window.history.replaceState(window.history.state, "", url);
    } catch {
      setFailed(true);
    } finally {
      lockRef.current = false;
      setLoading(false);
    }
  }, [cursor, page, scope.kategori, scope.koleksiyon, state.colors, state.q, state.sizes, state.sort]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !cursor || failed) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) void loadMore();
      },
      { rootMargin: "600px 0px" },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [cursor, failed, loadMore]);

  return (
    <div>
      <ul className={cn("grid", GRID_CLASS[layout])}>
        {items.map((product, index) => (
          <li key={product.id} className="min-w-0">
            <ListingCard
              product={product}
              layout={layout}
              imageAspect={imageAspect}
              priority={index < 4}
            />
          </li>
        ))}
      </ul>

      {cursor && !failed ? <div ref={sentinelRef} aria-hidden="true" className="h-px" /> : null}
      {loading ? <Loading className="mt-6" /> : null}
      {failed ? (
        <div role="alert" className="mt-6 flex flex-col items-center gap-3 py-6 text-15">
          <p>Ürünler yüklenemedi.</p>
          <button
            type="button"
            onClick={() => void loadMore()}
            className="border border-fg px-6 py-2 text-13 font-bold tracking-btn uppercase hover:bg-fg/10"
          >
            Tekrar dene
          </button>
        </div>
      ) : null}
    </div>
  );
}
