/**
 * Ürün sayfası açılınca çalan müzik: ürün slug'ı → ses dosyası (`public/audio/`).
 * Tarayıcılar sesli otomatik oynatmayı engeller; müzik ilk dokunuş/tıklamada başlar,
 * sayfada her zaman görünür bir aç/kapat düğmesi bulunur.
 */
export const productMusic: Record<string, { src: string }> = {
  "ev-gencleri-special-izmirli-yasin-koleksiyonu": {
    src: "/audio/izmirli-yasin-abone-muzigi.mp3",
  },
};
