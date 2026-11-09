import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

/**
 * Hafif ön kontrol (Next 16: `middleware.ts` değil `proxy.ts`). YALNIZ çerez varlığına bakar —
 * sahte/süresi dolmuş çerez geçebilir. Asıl yetki kontrolü sayfalarda/action'larda
 * `requireUser()` / `requireAdmin()` içindedir (`src/server/session.ts`).
 */
export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    const url = new URL("/giris", request.url);
    url.searchParams.set("next", request.nextUrl.pathname + request.nextUrl.search);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/hesabim/:path*", "/yonetim/:path*"],
};
