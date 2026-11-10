/**
 * Ürün formu kaydında stok çözümleme (saf, testli).
 *
 * Form açıldığında beden stoğu `original` idi. Yönetici formu açık tutarken müşteri satın alırsa DB'deki
 * `current` düşer. Mutlak değer yazmak satılan adetleri geri "üretirdi" (fazla satış). Bu yüzden:
 *  - değer DEĞİŞMEDİYSE (`incoming === original`) stok olduğu gibi kalır;
 *  - değiştiyse yöneticinin niyeti FARK olarak uygulanır: `current + (incoming - original)`.
 * `original` yoksa (eski istemci) mutlak ayar sayılır. Sonuç negatif olamaz.
 */
export type StockResolution = { ok: true; stock: number } | { ok: false; message: string };

export function resolveStock(current: number, incoming: number, original: number | undefined): StockResolution {
  if (!Number.isInteger(current) || !Number.isInteger(incoming) || current < 0 || incoming < 0) {
    return { ok: false, message: "Stok geçersiz." };
  }
  if (original === undefined) return { ok: true, stock: incoming };
  if (incoming === original) return { ok: true, stock: current };
  const next = current + (incoming - original);
  if (next < 0) {
    return {
      ok: false,
      message: `Stok bu arada değişti (şu an ${current}); formu yenileyip tekrar deneyin.`,
    };
  }
  return { ok: true, stock: next };
}
