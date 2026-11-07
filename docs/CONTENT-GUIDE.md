# CONTENT-GUIDE — Sayfa adları, ürünler, fiyatlar nasıl değişir?

Amaç: marka, menü, metin ve ürün içeriği **koda dokunmadan** (ya da tek dosyada) değiştirilebilsin.

## 1. Marka ve sabit metinler → `src/config/site.ts`
```ts
export const siteConfig = {
  name: "MARKA ADI",                    // header/footer/başlık/SEO
  logo: { light: "/brand/logo.svg", mark: "/brand/mark.svg" },
  announcements: ["STOKLAR YENİLENDİ! …"],      // G1 marquee
  promoMarquee: ["KAŞINTI, KEPEK … ÇÖZÜM …"],   // H3 marquee
  story: { title: "…", body: "…" },             // H6
  social: { instagram: "https://instagram.com/…" },
  contact: { email: "", phone: "", address: "", taxOffice: "", taxNo: "" },
  freeShippingThresholdTL: 1500,
};
```
## 2. Menü ve footer → `src/config/navigation.ts`
Ağaç yapısı: `{ label, href, children?: [...] }`. Mega menü ve footer buradan beslenir. Etiketleri değiştir, `href`'leri kendi kategori slug'larına bağla.

## 3. Ürün, koleksiyon, kategori, fiyat
- **Geliştirme:** `prisma/seed-data/*.ts` içindeki diziler (ürünler, koleksiyonlar, kategoriler, yorumlar). `npm run db:seed`.
  Fiyatlar TL cinsinden yazılır, yardımcı `tl(1249)` kuruşa çevirir: `priceMinor: tl(1249)`.
- **Canlı:** Yönetim paneli (`/yonetim`, Faz 11): ürün ekle/düzenle, bedenler + stok, görseller, fiyat/indirim, vurgu rengi, koleksiyon/kategori, yayına al.
- **Görseller:** ürün başına 3–6 görsel, **2:3 dikey**, en az 1200×1800, WebP/JPEG; ilk görsel liste kartı, ikincisi hover. Koleksiyon karosu: 3:4 dikey arka plan + saydam PNG/SVG wordmark.
  Dosya adı: `urun-slug-01.webp`. Alt metin zorunlu (admin formunda boş geçilemez).
- **Yer tutucular:** gerçek görsel gelene kadar `public/placeholders/` (nötr gri blok + ürün adı).

## 4. Ürün alanları nasıl doldurulur
| Alan | Örnek | Not |
|---|---|---|
| name | "Gece Oversize Tshirt - Siyah" | Renk kardeşlerinde " - Renk" son eki |
| listPrice / price | 1.499 / 1.399 | indirim yoksa ikisi eşit; rozet otomatik hesaplanır |
| features | "Kumaş: %100 pamuk, 240 gr" | PDP "Ürün Özellikleri" maddeleri |
| sizeNote | "Oversize … bir beden küçük alın" | kırmızı italik uyarı |
| accentHex | `#842215` | PDP butonları ve çapraz satış rozeti |
| upsellProduct + pct | Çorap, 30 | PDP çapraz satış kutusu |
| groupKey | "gece-oversize" | aynı modelin renkleri |

## 5. Değiştirme sırası (öneri)
1. `siteConfig` + logo → 2. `navigation.ts` → 3. kategori/koleksiyon seed'i → 4. 5–10 gerçek ürünle seed → 5. yasal metinler (CHECKLIST-LAUNCH) → 6. admin panelinden devam.

## 6. Yapılmayacaklar
Referanstaki marka adı, logo, illüstrasyon, ürün fotoğrafı, slogan ve metinleri olduğu gibi kullanma. Kendi içeriğin ya da lisanslı görseller.
