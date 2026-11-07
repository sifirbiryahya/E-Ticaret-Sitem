"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Icon } from "@/components/icons";
import { ShopImage } from "@/components/shop/shop-image";
import { IconButton } from "@/components/ui/icon-button";
import { Skeleton } from "@/components/ui/skeleton";
import { siteConfig } from "@/config/site";
import { formatTRY } from "@/lib/money";
import type { ProductCardDTO } from "@/server/dto";

const DEBOUNCE_MS = 250;
const MIN_QUERY_LENGTH = 2;

type SearchResult = { items: ProductCardDTO[]; total: number };
type Status = "idle" | "loading" | "done" | "error";

type SearchPanelProps = {
  onClose: () => void;
};

/**
 * Arama paneli (PAGES-SPEC S, wf-12; REF-YOK): header altından açılan `#000` panel. Büyük underline
 * girdi, 250 ms debounce, ≥ 2 karakter, en çok 8 canlı sonuç, "Tüm sonuçlar ›" → `/ara?q=`.
 * Esc / örtü / ✕ kapatır; ↑↓ girdi ↔ sonuçlar; Tab panel içinde döner; mobilde tam ekran.
 */
export function SearchPanel({ onClose }: SearchPanelProps) {
  const router = useRouter();
  const pathname = usePathname();
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const firstPathname = useRef(pathname);
  const titleId = useId();
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<SearchResult>({ items: [], total: 0 });
  const [status, setStatus] = useState<Status>("idle");

  const term = query.trim();
  const searchable = term.length >= MIN_QUERY_LENGTH;

  // Sayfa değişince (sonuç/ürün bağlantısı) panel kapanır.
  useEffect(() => {
    if (pathname !== firstPathname.current) onClose();
  }, [pathname, onClose]);

  useEffect(() => {
    inputRef.current?.focus();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  // Debounce + iptal: eski istek yenisini ezmez.
  useEffect(() => {
    if (!searchable) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setStatus("loading");
      try {
        const response = await fetch(`/api/ara?q=${encodeURIComponent(term)}`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        setResult((await response.json()) as SearchResult);
        setStatus("done");
      } catch (error) {
        if ((error as Error).name !== "AbortError") setStatus("error");
      }
    }, DEBOUNCE_MS);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [searchable, term]);

  const showResults = searchable && result.items.length > 0;
  const showEmpty = searchable && status === "done" && result.items.length === 0;
  const showSkeleton = searchable && status === "loading" && result.items.length === 0;

  function focusables(): HTMLElement[] {
    return [
      ...(panelRef.current?.querySelectorAll<HTMLElement>("input, a[href], button:not([disabled])") ?? []),
    ];
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key === "Tab") {
      const items = focusables();
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      const links = [...(panelRef.current?.querySelectorAll<HTMLElement>("[data-result-link]") ?? [])];
      if (links.length === 0) return;
      event.preventDefault();
      const index = links.findIndex((link) => link === document.activeElement);
      if (event.key === "ArrowDown") {
        links[Math.min(index + 1, links.length - 1)]?.focus();
      } else if (index <= 0) {
        inputRef.current?.focus();
      } else {
        links[index - 1]?.focus();
      }
    }
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!searchable) return;
    onClose();
    router.push(`/ara?q=${encodeURIComponent(term)}`);
  }

  return (
    <>
      <button
        type="button"
        tabIndex={-1}
        aria-label="Aramayı kapat"
        onClick={onClose}
        className="fixed inset-x-0 top-header-mobile bottom-0 hidden cursor-default bg-scrim lg:top-header lg:block"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="false"
        aria-labelledby={titleId}
        onKeyDown={onKeyDown}
        className="fixed inset-x-0 top-header-mobile bottom-0 overflow-y-auto bg-header animate-fade-in lg:top-header lg:bottom-auto lg:max-h-[calc(100dvh-var(--spacing-header))] lg:min-h-search-panel lg:border-b lg:border-header-line"
      >
        <div className="mx-auto w-full max-w-search px-4 pt-6 pb-10 lg:pt-5">
          <h2 id={titleId} className="sr-only">
            Ürün ara
          </h2>
          <form role="search" onSubmit={submit} className="relative">
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Ara"
              placeholder="Ara…"
              autoComplete="off"
              enterKeyHint="search"
              className="h-search-input w-full border-0 border-b border-field-line appearance-none bg-transparent pr-24 text-28 text-fg [&::-webkit-search-cancel-button]:hidden placeholder:text-fg-muted focus:border-fg"
            />
            <div className="absolute inset-y-0 right-0 flex items-center">
              <IconButton type="submit" aria-label="Ara">
                <Icon name="search" />
              </IconButton>
              <IconButton aria-label="Aramayı kapat" onClick={onClose}>
                <Icon name="close" />
              </IconButton>
            </div>
          </form>

          <p aria-live="polite" className="sr-only">
            {status === "done" ? `${result.total} sonuç bulundu` : ""}
          </p>

          {!searchable || showEmpty ? (
            <div className="pt-6">
              {showEmpty ? (
                <p className="pb-4 text-15">“{term}” için sonuç bulunamadı.</p>
              ) : null}
              {siteConfig.popularSearches.length > 0 ? (
                <>
                  <p className="pb-3 text-13 font-semibold text-fg-muted">Popüler aramalar</p>
                  <ul className="flex flex-wrap gap-3">
                    {siteConfig.popularSearches.map((popular) => (
                      <li key={popular}>
                        <button
                          type="button"
                          onClick={() => setQuery(popular)}
                          className="h-7.5 rounded-pill border border-fg px-5 text-13 font-semibold hover:bg-fg/10"
                        >
                          {popular}
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </div>
          ) : null}

          {showSkeleton ? (
            <ul aria-hidden="true" className="grid grid-cols-2 gap-4 pt-8 lg:grid-cols-4">
              {Array.from({ length: 4 }, (_, i) => (
                <li key={i}>
                  <Skeleton className="aspect-4/3 w-full" />
                  <Skeleton className="mt-3 h-4 w-2/3" />
                  <Skeleton className="mt-2 h-4 w-1/3" />
                </li>
              ))}
            </ul>
          ) : null}

          {showResults ? (
            <ul className="grid grid-cols-2 gap-x-4 gap-y-6 pt-8 lg:grid-cols-4">
              {result.items.map((product) => (
                <li key={product.id} className="min-w-0">
                  <Link href={`/urun/${product.slug}`} data-result-link className="group block">
                    <span className="relative block aspect-4/3 overflow-hidden bg-surface-2">
                      {product.image ? (
                        <ShopImage
                          image={product.image}
                          alt=""
                          fill
                          sizes="(min-width: 1024px) 200px, 45vw"
                          className="object-cover"
                        />
                      ) : null}
                      {product.soldOut ? (
                        <span className="absolute inset-0 bg-soldout-wash/50" />
                      ) : null}
                    </span>
                    <span className="mt-2 block text-13 font-bold">{siteConfig.name}</span>
                    <span className="block truncate text-13 group-hover:underline">
                      {product.name}
                      {product.soldOut ? <span className="sr-only"> (tükendi)</span> : null}
                    </span>
                    <span className="mt-1 flex items-baseline gap-2 text-13 font-bold">
                      {formatTRY(product.priceMinor)}
                      {product.discountPercent > 0 ? (
                        <del className="font-normal text-fg-muted">
                          {formatTRY(product.listPriceMinor)}
                        </del>
                      ) : null}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}

          {searchable ? (
            <div className="flex justify-end pt-6">
              <Link
                href={`/ara?q=${encodeURIComponent(term)}`}
                className="inline-flex items-center gap-1 text-sm font-bold hover:underline"
              >
                Tüm sonuçlar
                <Icon name="chevron-right" className="size-4" />
              </Link>
            </div>
          ) : null}
        </div>
      </div>
    </>
  );
}
