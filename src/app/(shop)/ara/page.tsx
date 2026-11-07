import type { Metadata } from "next";
import { ListingPage } from "@/components/shop/listing-page";
import { parseListingParams } from "@/lib/listing";
import { listingMetadata } from "@/lib/listing-seo";

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const state = parseListingParams(await searchParams);
  return listingMetadata({
    title: state.q ? `“${state.q}” araması` : "Arama",
    path: "/ara",
    state,
    alwaysNoindex: true,
  });
}

/** Tam sonuç sayfası: WIDE düzen, filtre sütunu yok (PAGES-SPEC S, REF-YOK). */
export default async function SearchPage({ searchParams }: PageProps) {
  const state = parseListingParams(await searchParams);

  return (
    <ListingPage
      title={state.q ? `“${state.q}”` : "Arama"}
      path="/ara"
      layout="WIDE"
      imageAspect="PORTRAIT"
      scope={{}}
      state={state}
      search
    />
  );
}
