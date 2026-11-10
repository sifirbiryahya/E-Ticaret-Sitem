"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loading } from "@/components/ui/spinner";

const INTERVAL_MS = 4000;
const MAX_ATTEMPTS = 15;

/**
 * Ödeme henüz doğrulanmadı (webhook/callback gecikmesi): sayfa periyodik `router.refresh()` ile sunucuya sorar.
 * Üst sınır aşılırsa kullanıcıya sayfayı yenilemesi ya da e-postasını kontrol etmesi söylenir.
 */
export function PendingRefresh() {
  const router = useRouter();
  const [attempts, setAttempts] = useState(0);

  useEffect(() => {
    if (attempts >= MAX_ATTEMPTS) return;
    const timer = window.setTimeout(() => {
      router.refresh();
      setAttempts((value) => value + 1);
    }, INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [attempts, router]);

  if (attempts >= MAX_ATTEMPTS) {
    return (
      <p role="status" className="text-15">
        Ödemeniz hâlâ doğrulanamadı. Birkaç dakika sonra bu sayfayı yenileyin; onay e-postası geldiyse siparişiniz
        alınmıştır.
      </p>
    );
  }
  return <Loading label="Ödeme doğrulanıyor" className="justify-start py-0" />;
}
