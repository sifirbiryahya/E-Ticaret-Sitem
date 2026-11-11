/** Yönetim paneli ortak sabitleri. */

/** Bu adet ve altı "düşük stok" uyarısı verir. */
export const LOW_STOCK_THRESHOLD = 3;

/** Yönetim listelerinde sayfa başına satır. */
export const ADMIN_PAGE_SIZE = 20;

/** Yönetim menüsü (tek kaynak: gezinti + panel kısayolları). */
export const ADMIN_NAV = [
  { href: "/yonetim", label: "Panel", exact: true },
  { href: "/yonetim/siparisler", label: "Siparişler" },
  { href: "/yonetim/urunler", label: "Ürünler" },
  { href: "/yonetim/koleksiyonlar", label: "Koleksiyonlar" },
  { href: "/yonetim/kategoriler", label: "Kategoriler" },
  { href: "/yonetim/yorumlar", label: "Yorumlar" },
  { href: "/yonetim/kuponlar", label: "Kuponlar" },
  { href: "/yonetim/mesajlar", label: "Mesajlar" },
  { href: "/yonetim/ayarlar", label: "Ayarlar" },
] as const;
