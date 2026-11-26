"use client";

import "./globals.css";
import { StatusMessage } from "@/components/shop/status-message";
import { Button } from "@/components/ui/button";

/**
 * Kök düzenin kendisi çöktüğünde (REF-YOK): kendi belgesini kurar, header/footer yoktur.
 * `metadata` desteklenmez → React `<title>`.
 */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="tr">
      <body className="bg-bg font-sans text-fg antialiased">
        <title>Bir hata oluştu</title>
        <StatusMessage
          code="500"
          title="Bir şeyler ters gitti"
          description="Site şu anda yüklenemiyor. Birkaç dakika sonra tekrar dene."
        >
          <Button variant="inverse" onClick={() => retry()}>
            Tekrar dene
          </Button>
          {/* Kök düzen çöktüğünde istemci yönlendiricisine güvenilmez: tam sayfa yüklemesi bilinçli. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/" className="text-sm font-extrabold tracking-btn uppercase hover:underline">
            Ana sayfaya dön
          </a>
        </StatusMessage>
      </body>
    </html>
  );
}
