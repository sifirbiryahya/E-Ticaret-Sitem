/** BreadcrumbList JSON-LD için saf yardımcılar (görünür ekmek kırıntısı yok: referansta yok). */
export type Crumb = { name: string; path: string };

const HOME: Crumb = { name: "Anasayfa", path: "/" };

type NamedSlug = { slug: string; name: string };

/** Ürün: Anasayfa › (üst kategori) › kategori › ürün. */
export function productCrumbs(product: {
  slug: string;
  name: string;
  category: { slug: string; name: string; parent: NamedSlug | null };
}): Crumb[] {
  const crumbs: Crumb[] = [HOME];
  if (product.category.parent) {
    crumbs.push({ name: product.category.parent.name, path: `/kategori/${product.category.parent.slug}` });
  }
  crumbs.push({ name: product.category.name, path: `/kategori/${product.category.slug}` });
  crumbs.push({ name: product.name, path: `/urun/${product.slug}` });
  return crumbs;
}

/** Kategori / koleksiyon sayfası: Anasayfa › (üst) › kendisi. */
export function listingCrumbs(context: {
  kind: "category" | "collection";
  slug: string;
  title: string;
  parent: NamedSlug | null;
}): Crumb[] {
  const base = context.kind === "category" ? "/kategori" : "/koleksiyon";
  const crumbs: Crumb[] = [HOME];
  if (context.parent) crumbs.push({ name: context.parent.name, path: `${base}/${context.parent.slug}` });
  crumbs.push({ name: context.title, path: `${base}/${context.slug}` });
  return crumbs;
}

export function breadcrumbJsonLd(crumbs: readonly Crumb[], siteUrl: string) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: new URL(crumb.path, siteUrl).toString(),
    })),
  };
}
