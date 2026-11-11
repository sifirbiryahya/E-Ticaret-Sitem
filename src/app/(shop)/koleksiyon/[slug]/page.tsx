import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ListingPage } from "@/components/shop/listing-page";
import { listingCrumbs } from "@/lib/breadcrumbs";
import { parseListingParams } from "@/lib/listing";
import { listingMetadata } from "@/lib/listing-seo";
import { getCollectionContext } from "@/server/listing";

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const loadContext = cache(async (slug: string) => getCollectionContext(decodeURIComponent(slug)));

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const context = await loadContext((await params).slug);
  if (!context) return {};
  return listingMetadata({
    title: context.title,
    path: `/koleksiyon/${context.slug}`,
    state: parseListingParams(await searchParams),
  });
}

export default async function CollectionPage({ params, searchParams }: PageProps) {
  const context = await loadContext((await params).slug);
  if (!context) notFound();

  return (
    <ListingPage
      title={context.title}
      path={`/koleksiyon/${context.slug}`}
      layout={context.layout}
      imageAspect={context.imageAspect}
      scope={{ koleksiyon: context.slug }}
      crumbs={listingCrumbs(context)}
      state={parseListingParams(await searchParams)}
    />
  );
}
