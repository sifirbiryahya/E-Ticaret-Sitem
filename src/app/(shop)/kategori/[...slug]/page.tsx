import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ListingPage } from "@/components/shop/listing-page";
import { listingCrumbs } from "@/lib/breadcrumbs";
import { parseListingParams } from "@/lib/listing";
import { listingMetadata } from "@/lib/listing-seo";
import { getCategoryContext } from "@/server/listing";

type PageProps = {
  params: Promise<{ slug: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** `/kategori/giyim` ve iç içe `/kategori/giyim/tshirt`: son parça kategori slug'ıdır. */
const loadContext = cache(async (segments: string[]) => {
  const slug = segments[segments.length - 1];
  return slug ? getCategoryContext(decodeURIComponent(slug)) : null;
});

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const context = await loadContext((await params).slug);
  if (!context) return {};
  return listingMetadata({
    title: context.title,
    path: `/kategori/${context.slug}`,
    state: parseListingParams(await searchParams),
  });
}

export default async function CategoryPage({ params, searchParams }: PageProps) {
  const context = await loadContext((await params).slug);
  if (!context) notFound();

  return (
    <ListingPage
      title={context.title}
      path={`/kategori/${context.slug}`}
      layout={context.layout}
      imageAspect={context.imageAspect}
      scope={{ kategori: context.slug }}
      crumbs={listingCrumbs(context)}
      state={parseListingParams(await searchParams)}
    />
  );
}
