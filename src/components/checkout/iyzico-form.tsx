"use client";

import { useEffect, useRef } from "react";

type IyzicoFormProps = {
  /** SUNUCUNUN döndürdüğü `checkoutFormContent` (iyzico betiği ya da sahte kipte test formu). Kullanıcı girdisi değildir. */
  content: string;
};

/**
 * Gömülü ödeme formu. `innerHTML` ile eklenen `<script>` çalışmaz; bu yüzden içerik yerleştirildikten sonra
 * script öğeleri aynı öznitelik/metinle yeniden oluşturulup çalıştırılır. Kart verisi bizim koda girmez:
 * form iyzico'nun betiğiyle iyzico'nun alan adından çizilir. Yalnız sunucu çıktısı verilmelidir.
 */
export function IyzicoForm({ content }: IyzicoFormProps) {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = container.current;
    if (!root) return;
    // iyzico betiği `var iyziInit` ile korunur; yeniden bağlanırken (Düzenle → tekrar) sıfırla.
    (window as unknown as Record<string, unknown>).iyziInit = undefined;

    root.innerHTML = content;
    for (const old of Array.from(root.querySelectorAll("script"))) {
      const fresh = document.createElement("script");
      for (const { name, value } of Array.from(old.attributes)) fresh.setAttribute(name, value);
      fresh.text = old.text;
      old.replaceWith(fresh);
    }
    return () => {
      root.innerHTML = "";
    };
  }, [content]);

  return (
    <div
      ref={container}
      data-testid="odeme-formu"
      className="min-h-24 [&_[data-fake-iyzico]]:flex [&_[data-fake-iyzico]]:flex-col [&_[data-fake-iyzico]_button]:h-field-co [&_[data-fake-iyzico]_button]:w-full [&_[data-fake-iyzico]_button]:rounded-co [&_[data-fake-iyzico]_button]:bg-co-primary [&_[data-fake-iyzico]_button]:text-15 [&_[data-fake-iyzico]_button]:font-semibold [&_[data-fake-iyzico]_button]:text-fg"
    />
  );
}
