import { NextResponse } from "next/server";
import { z } from "zod";
import { getSearchSuggestions } from "@/server/listing";

const querySchema = z.object({ q: z.string().trim().max(100) });

/** Arama paneli canlı sonuçları (en çok 8 ürün). */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parsed = querySchema.safeParse({ q: searchParams.get("q") ?? "" });
  if (!parsed.success) return NextResponse.json({ error: "Geçersiz istek" }, { status: 400 });

  try {
    const result = await getSearchSuggestions(parsed.data.q);
    return NextResponse.json(result, { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60" } });
  } catch {
    return NextResponse.json({ error: "Arama yapılamadı" }, { status: 500 });
  }
}
