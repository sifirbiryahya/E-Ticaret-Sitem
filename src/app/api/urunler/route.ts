import { NextResponse } from "next/server";
import { z } from "zod";
import { PAGE_SIZE, parseListingParams } from "@/lib/listing";
import { getProducts } from "@/server/products";
import { RATE_RULES, publicApiLimit } from "@/server/rate-limit";

const querySchema = z.object({
  kategori: z.string().trim().min(1).max(100).optional(),
  koleksiyon: z.string().trim().min(1).max(100).optional(),
  imlec: z.string().trim().min(1).max(100).optional(),
});

/** Sonsuz kaydırma: bir sonraki 24'lük sayfa (imleç tabanlı). */
export async function GET(request: Request) {
  const limited = await publicApiLimit(RATE_RULES.publicList, request.headers);
  if (limited) return limited;
  const { searchParams } = new URL(request.url);
  const scope = querySchema.safeParse({
    kategori: searchParams.get("kategori") ?? undefined,
    koleksiyon: searchParams.get("koleksiyon") ?? undefined,
    imlec: searchParams.get("imlec") ?? undefined,
  });
  if (!scope.success) return NextResponse.json({ error: "Geçersiz istek" }, { status: 400 });

  const state = parseListingParams(searchParams);
  try {
    const result = await getProducts({
      categorySlug: scope.data.kategori,
      collectionSlug: scope.data.koleksiyon,
      q: state.q || undefined,
      sizes: state.sizes,
      colors: state.colors,
      sort: state.sort,
      cursor: scope.data.imlec,
      limit: PAGE_SIZE,
    });
    return NextResponse.json(result, { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=30" } });
  } catch {
    return NextResponse.json({ error: "Ürünler yüklenemedi" }, { status: 500 });
  }
}
