import { NextResponse } from "next/server";
import { cartPriceRequestSchema, getCartPricing } from "@/server/cart";

const NO_STORE = { "Cache-Control": "no-store" };

/**
 * Sepet fiyat/stok doğrulaması. İstemci yalnız `{variantId, qty, upsellOf?}` yollar; tutarlar,
 * stok ve çapraz satış indirimi DB'den hesaplanır (CLAUDE.md §4 Güvenlik).
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Geçersiz istek" }, { status: 400, headers: NO_STORE });
  }

  const parsed = cartPriceRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Geçersiz istek" }, { status: 400, headers: NO_STORE });
  }

  try {
    const result = await getCartPricing(parsed.data.lines);
    return NextResponse.json(result, { headers: NO_STORE });
  } catch {
    return NextResponse.json({ error: "Sepet doğrulanamadı" }, { status: 500, headers: NO_STORE });
  }
}
