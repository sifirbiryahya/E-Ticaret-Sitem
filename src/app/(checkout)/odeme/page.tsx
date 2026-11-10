import type { Metadata } from "next";
import { CheckoutFlow } from "@/components/checkout/checkout-flow";
import { listAddresses } from "@/server/addresses";
import { getSession } from "@/server/session";

export const metadata: Metadata = {
  title: "Ödeme",
  robots: { index: false, follow: false },
};

// Oturum ve kayıtlı adresler istek başına okunur (ISR yok).
export const dynamic = "force-dynamic";

/**
 * Ödeme (K): sunucu yalnız oturumu ve kayıtlı adresleri okur; sepet istemcidedir (localStorage) ve
 * fiyatlar `/api/cart/price` ile DB'den gelir. Misafir akışı açıktır (`proxy.ts` korumaz).
 */
export default async function CheckoutPage() {
  let user: { email: string } | null = null;
  let addresses: Awaited<ReturnType<typeof listAddresses>> = [];
  try {
    const session = await getSession();
    if (session) {
      user = { email: session.user.email };
      addresses = await listAddresses(session.user.id);
    }
  } catch {
    // Oturum okunamazsa misafir akışı (e-posta formdan alınır).
    user = null;
    addresses = [];
  }
  return <CheckoutFlow user={user} addresses={addresses} />;
}
