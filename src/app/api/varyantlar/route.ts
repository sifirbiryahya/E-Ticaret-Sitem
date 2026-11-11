import { NextResponse } from "next/server";
import { z } from "zod";
import { getVariantOptions } from "@/server/cart";
import { RATE_RULES, publicApiLimit } from "@/server/rate-limit";

const querySchema = z.object({ slug: z.string().trim().min(1).max(200) });

/** Hızlı "Sepete ekle" paneli: ürünün bedenleri ve stok durumu. */
export async function GET(request: Request) {
  const limited = await publicApiLimit(RATE_RULES.publicCart, request.headers);
  if (limited) return limited;
  const { searchParams } = new URL(request.url);
  const parsed = querySchema.safeParse({ slug: searchParams.get("slug") ?? "" });
  if (!parsed.success) return NextResponse.json({ error: "Geçersiz istek" }, { status: 400 });

  try {
    const result = await getVariantOptions(parsed.data.slug);
    if (!result) return NextResponse.json({ error: "Ürün bulunamadı" }, { status: 404 });
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Bedenler alınamadı" }, { status: 500 });
  }
}
