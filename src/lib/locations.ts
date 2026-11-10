import raw from "@/data/tr-locations.json";

/**
 * İl / ilçe veri seti (kaynak ve lisans: docs/DATA-SOURCES.md). Saf okuma; hem formlar (İl ▾ / İlçe ▾)
 * hem sunucu (il–ilçe çapraz doğrulama) aynı veriyi kullanır. Adlar Türkçe yazımıyla birebir saklanır.
 */
export type Province = { plate: number; name: string; districts: readonly string[] };

export const PROVINCES: readonly Province[] = raw;

const byName = new Map(PROVINCES.map((province) => [province.name, province]));

export function provinceNames(): string[] {
  return PROVINCES.map((province) => province.name);
}

/** Bilinmeyen il için boş liste. */
export function districtsOf(city: string): readonly string[] {
  return byName.get(city)?.districts ?? [];
}

export function isValidProvince(city: string): boolean {
  return byName.has(city);
}

/** İl ve ilçe veri setinde birlikte varsa `true` (büyük/küçük harf ve yazım birebir). */
export function isValidLocation(city: string, district: string): boolean {
  return districtsOf(city).includes(district);
}

/**
 * Form hata mesajları için: il listede yoksa `city`, il geçerli ama ilçe eşleşmiyorsa `district` hatası.
 * Geçerli çiftte `null`. Hesap adres action'ı bunu `addressSchema` DIŞINDA uygular (şema serbest metin kalır).
 */
export function locationErrors(city: string, district: string): { city?: string; district?: string } | null {
  if (!isValidProvince(city)) return { city: "Listeden bir il seçin" };
  if (!districtsOf(city).includes(district)) return { district: "Listeden bir ilçe seçin" };
  return null;
}
