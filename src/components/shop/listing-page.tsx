import Link from "next/link";
import { breadcrumbJsonLd, type Crumb } from "@/lib/breadcrumbs";
import { getEnv } from "@/lib/env";
import { PAGE_SIZE, serializeListingParams, type ListingState } from "@/lib/listing";
import { cn } from "@/lib/utils";
import { getFacets, getProducts, type ProductFilters } from "@/server/products";
import { FilterPanel, MobileFilters } from "./filter-panel";
import { JsonLd } from "./json-ld";
import type { ListingImageAspect, ListingLayout } from "./listing-card";
import { ProductGrid } from "./product-grid";
import { SortMenu } from "./sort-menu";

type ListingPageProps = {
  /** Sayfa başlığı (`h1`). */
  title: string;
  /** Sayfa yolu (kanonik/JSON-LD için), ör. `/kategori/giyim`. */
  path: string;
  layout: ListingLayout;
  imageAspect: ListingImageAspect;
  scope: { kategori?: string; koleksiyon?: string };
  state: ListingState;
  /** Arama sayfası: sonuç adedi gösterilir, boş durum metni değişir. */
  search?: boolean;
  /** BreadcrumbList JSON-LD için yol (görünür ekmek kırıntısı yok). Arama sayfasında verilmez. */
  crumbs?: Crumb[];
};

const EMPTY_FACETS = { sizes: [], colors: [] };

/**
 * Listeleme sayfası çerçevesi (PAGES-SPEC L): başlık · filtre sütunu (SIDEBAR) · sıralama ·
 * ızgara + sonsuz kaydırma · boş durum · ItemList JSON-LD.
 * SSR: `?sayfa=n` kadar sayfa (n × 24 ürün) basılır → paylaşılan/geri URL aynı listeyi verir.
 */
export async function ListingPage({
  title,
  path,
  layout,
  imageAspect,
  scope,
  state,
  search = false,
  crumbs,
}: ListingPageProps) {
  const filters: ProductFilters = {
    categorySlug: scope.kategori,
    collectionSlug: scope.koleksiyon,
    q: state.q || undefined,
  };
  const sidebar = layout === "SIDEBAR";

  const [list, facets] = await Promise.all([
    getProducts({
      ...filters,
      sizes: state.sizes,
      colors: state.colors,
      sort: state.sort,
      limit: PAGE_SIZE * state.page,
    }),
    sidebar ? getFacets(filters) : Promise.resolve(EMPTY_FACETS),
  ]);

  const siteUrl = getEnv().NEXT_PUBLIC_SITE_URL;
  const itemListJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: title,
    numberOfItems: list.total,
    itemListElement: list.items.slice(0, PAGE_SIZE).map((product, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: new URL(`/urun/${product.slug}`, siteUrl).toString(),
      name: product.name,
    })),
  };

  const gridKey = `${path}?${serializeListingParams({ ...state, page: 1 })}`;
  const clearHref = state.q ? `${path}?q=${encodeURIComponent(state.q)}` : path;
  const sort = <SortMenu state={state} />;

  return (
    <div className={cn("pb-16", sidebar ? "px-4 lg:pr-0" : "px-3")}>
      {sidebar ? (
        <div className="flex items-start justify-between gap-4 pt-7 pb-6 lg:pr-4 lg:pb-7.5">
          <h1 className="text-28 leading-tight font-medium lg:text-32">{title}</h1>
          {sort}
        </div>
      ) : (
        // Sıralama menüsü başlıkla aynı satırda sağda (≥ md); dar ekranda başlığın altında.
        <div className="relative pt-9 pb-6 md:pb-10">
          <h1 className="text-center text-28 leading-tight font-extrabold uppercase">{title}</h1>
          {search ? (
            <p aria-live="polite" className="pt-1 text-center text-sm text-fg-muted">
              {list.total} ürün bulundu
            </p>
          ) : null}
          <div className="flex justify-end pt-2 md:absolute md:top-9 md:right-0 md:pt-0">{sort}</div>
        </div>
      )}

      <div
        className={cn(
          sidebar && "lg:grid lg:grid-cols-[var(--container-filter)_minmax(0,1fr)] lg:gap-x-filter-gap",
        )}
      >
        {sidebar ? (
          <>
            <div className="pb-6 lg:hidden">
              <MobileFilters facets={facets} state={state} total={list.total} />
            </div>
            <aside aria-label="Filtreler" className="hidden lg:-mt-2 lg:block">
              <FilterPanel facets={facets} state={state} />
            </aside>
          </>
        ) : null}

        <div className="min-w-0">
          {list.items.length > 0 ? (
            <ProductGrid
              key={gridKey}
              initialItems={list.items}
              initialCursor={list.nextCursor}
              initialPage={state.page}
              scope={scope}
              state={state}
              layout={layout}
              imageAspect={imageAspect}
            />
          ) : (
            <div role="status" className="flex flex-col items-center gap-4 py-24 text-center">
              <p className="text-17 font-medium">
                {search
                  ? `“${state.q}” için sonuç bulunamadı.`
                  : "Bu filtrelerle ürün bulunamadı."}
              </p>
              {search ? (
                <p className="text-sm text-fg-muted">
                  Yazımı kontrol edin ya da daha kısa bir arama deneyin.
                </p>
              ) : (
                <Link href={clearHref} className="text-15 font-bold underline">
                  Filtreleri temizle
                </Link>
              )}
            </div>
          )}
        </div>
      </div>

      <JsonLd data={itemListJsonLd} />
      {crumbs ? <JsonLd data={breadcrumbJsonLd(crumbs, siteUrl)} /> : null}
    </div>
  );
}
