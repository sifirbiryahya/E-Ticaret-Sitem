import { NextResponse } from "next/server";
import { z } from "zod";
import { getSearchSuggestions } from "@/server/listing";
import { RATE_RULES, publicApiLimit } from "@/server/rate-limit";

const querySchema = z.object({ q: z.string().trim().max(100) });

/** Arama paneli canlı sonuçları (en çok 8 ürün). */
export async function GET(request: Request) {
  const limited = await publicApiLimit(RATE_RULES.publicSearch, request.headers);
  if (limited) return limited;
  const { searchParams } = new URL(request.url);
  const parsed = querySchema.safeParse({ q: searchParams.get("q") ?? "" });
  if (!parsed.success) return NextResponse.json({ error: "Geçersiz istek" }, { status: 400 });

  try {
    const result = await getSearchSuggestions(parsed.data.q);
    return NextResponse.json(result, { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=30" } });
  } catch {
    return NextResponse.json({ error: "Arama yapılamadı" }, { status: 500 });
  }
}
