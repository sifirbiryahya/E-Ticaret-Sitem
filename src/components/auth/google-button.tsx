"use client";

import { useState } from "react";
import { GoogleGIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

/** "ya da" ayırıcısı + Google pill (A3). Anahtarlar tanımlı değilse sayfa bunu hiç render etmez. */
export function GoogleButton({ next, label = "Google ile giriş yap" }: { next: string; label?: string }) {
  const [pending, setPending] = useState(false);

  async function onClick() {
    setPending(true);
    const { error } = await authClient.signIn.social({
      provider: "google",
      callbackURL: next,
      errorCallbackURL: "/giris?hata=google",
    });
    // Başarıda tarayıcı Google'a yönlenir; buraya yalnız hatada gelinir.
    if (error) setPending(false);
  }

  return (
    <>
      <div className="relative mt-7 flex items-center" role="separator">
        <span className="h-px w-full bg-fg" />
        <span className="absolute left-1/2 -translate-x-1/2 bg-fg px-3 text-13 text-fg-muted">ya da</span>
      </div>
      <Button
        variant="outline-pill"
        onClick={onClick}
        loading={pending}
        leading={<GoogleGIcon />}
        className="mx-auto mt-6 h-10.5 min-h-0 w-32 px-3 py-0 text-11 leading-4"
      >
        {label}
      </Button>
    </>
  );
}
