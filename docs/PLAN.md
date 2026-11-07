# PLAN — Faz planı ve durum

Durum işareti: ⬜ başlamadı · 🟡 sürüyor · ✅ bitti.
Kural: bir faz ✅ olmadan sonrakine geçilmez. Her faz kendi `prompts/phase-NN.md` dosyasına sahiptir.

| # | Faz | Çıktı | Ajan | Durum |
|---|---|---|---|---|
| 0 | Hazırlık ve göz alıştırma | Ortam, MCP, `docs/REFERENCE-NOTES.md` | design-extractor | ✅ |
| 1 | İskelet + sürüm kilidi + token'lar | Çalışan boş Next 16 uygulaması, tema, font, `npm run check` | ui-builder | ✅ |
| 2 | Tasarım sistemi bileşenleri | `/styleguide` sayfası, tüm temel bileşenler | ui-builder | ✅ |
| 3 | Global yerleşim | Header (3 varyant), mega menü, mobil menü, footer | ui-builder | ✅ |
| 4 | Veri katmanı | Prisma 7 şema, migrasyon, seed, repository, para/fiyat testleri | backend-engineer | ✅ |
| 5 | Ana sayfa | Beyaz kayan şeritler, hero, ürün carousel, yorumlar, hikâye, koleksiyon ızgarası | ui-builder | ✅ |
| 6 | Listeleme + filtre + arama | Koleksiyon/kategori sayfaları, facet filtre, sonsuz kaydırma, arama | ui-builder + backend-engineer | ✅ |
| 7 | Ürün detay sayfası | Galeri, beden seçici, çapraz satış, accordion, yorumlar, benzer ürünler | ui-builder | ⬜ |
| 8 | Sepet | Zustand store, yan çekmece, sepet sayfası, sunucu doğrulaması | ui-builder + backend-engineer | ⬜ |
| 9 | Üyelik | Better Auth (e-posta/şifre + Google), giriş/kayıt, hesap sayfaları | backend-engineer | ⬜ |
| 10 | Ödeme akışı | Checkout (3 adım), iyzico, sipariş, e-posta | backend-engineer | ⬜ |
| 11 | Yönetim paneli | Ürün/sipariş/stok CRUD, görsel yükleme | backend-engineer + ui-builder | ⬜ |
| 12 | Yayına hazırlık | Yasal sayfalar, SEO, performans, erişilebilirlik, güvenlik, CI, deploy | a11y-perf-auditor + security-reviewer | ⬜ |

## Bağımlılıklar
`0 → 1 → 2 → 3 → (4 ∥ 5) → 6 → 7 → 8 → 9 → 10 → 11 → 12`
(4 ve 5 paralel gidebilir; 5 için seed verisi yoksa geçici sabit veri kullanılır.)

## Her fazın ortak "Bitti" tanımı
- [ ] `npm run check` yeşil
- [ ] UI içeren fazda `/visual-diff` raporunda P0/P1 yok (1919 · 1138 · 413 px)
- [ ] Yeni bağımlılık varsa `STACK-LOCK.md` güncel
- [ ] `docs/PLAN.md` durumu ve Notlar güncel
- [ ] Kullanıcıya 3 maddelik "elle kontrol et" listesi verildi

## MVP kapsamı dışı (sonra)
Çoklu dil/para birimi · kargo firması API entegrasyonu · e-fatura · kupon kampanya motoru ·
favoriler/istek listesi · stok bildirimi · mobil uygulama.

## Notlar (Claude günceller)
- **Faz 0 (2026-11-07):** `docs/REFERENCE-NOTES.md` yazıldı — 12 referans sayfa için bölüm sırası, etkileşim ipuçları, [ÇELİŞKİ]/[EKSİK] listesi ve 16 maddelik REF-YOK türetme tablosu. Kod/paket yok.
- Ortam: Node v24.11.1 (kilit "22 LTS"; Prisma 7 / Next 16 aralıklarıyla uyumlu → karar kullanıcıda), npm 11.6.2; klasör git deposu değil, `.gitignore` yok; Playwright MCP `@latest` (kilit 0.0.84), context7 sürümsüz (kilit 4.5.1).
- **Kararlar işlendi (2026-11-07):** Node 24 ile devam; `git init` + `.gitignore` yapıldı (commit yok); MCP'ler olduğu gibi; canlı ölçüm yapılmayacak (adres yok). Çelişkilerde ekran görüntüsü kazanır — yıldız (`--color-star-review`), görsel oranı (`Category.imageAspect`), checkout `--radius-co: 8px` ve diğerleri `docs/REFERENCE-NOTES.md` "KARARLAR" bölümünde.
- Faz 1'de `DESIGN-SYSTEM.md`'ye yeni token'lar işlenecek; "tahmin" değerler ekran görüntülerinden yaklaşık alınır, `visual-diff` ile ayarlanır.
- **Faz 1 (2026-11-07):** Next 16.4.5 iskeleti STACK-LOCK sürümleriyle birebir kuruldu (`npm ls` doğrulandı); `check` (lint+typecheck+12 Vitest) ve `build` yeşil. `globals.css` `@theme`: tüm DESIGN-SYSTEM renkleri + `--color-star-review`, `--radius-co` + adlı radius token'ları, `wide: 90rem`, `--accent`/`--accent-dark` (`color-mix`); Poppins (latin+latin-ext). Tarayıcıda body `rgb(8,11,11)`, Poppins yüklü, ş ğ İ ı doğru.
- Scaffold şablonunun kilide aykırı ayarları (turbopack Tailwind yükleyici, `cacheComponents`, react 19.3.0) uygulanmadı — ayrıntı `STACK-LOCK.md` "Faz 1 doğrulaması". `agentRules: false` ile `AGENTS.md` üretimi kapatıldı.
- `/visual-diff` bu fazda uygulanamaz (referansa eşlenen sayfa yok); token kontrolü computed style ile yapıldı. `e2e/smoke.spec.ts` yazıldı ama Playwright tarayıcısı (`npx playwright install chromium`) kurulmadığı için çalıştırılmadı.
- Kullanıcı onayıyla tamamlandı: `prettier-plugin-tailwindcss@0.8.1` eklendi (STACK-LOCK'a işlendi), chromium kuruldu ve `npm run e2e` 3 projede (wide/laptop/mobile) geçti, `.env.example` yazıldı.
- Not: `.claude/settings.json` içindeki `Read(./.env.*)` deny kuralı `.env.example`'a da uyuyor → Write aracı reddetti, dosya kullanıcı izniyle Bash ile yazıldı. İleride `.env.example` güncellenecekse aynı sorun çıkar; kurala istisna eklemek gerekir. `npm audit`: üretim bağımlılıklarında 0, dev zincirinde (minimatch) 8 orta seviye — sürüm kilidi nedeniyle dokunulmadı.
- **Faz 2 (2026-11-07):** `src/components/ui` (Container, Button/ButtonLink, Badge, SizeChip+ChipGroup, Rating, Price, Field ailesi, PasswordInput, Accordion, Tabs, Drawer, Marquee, Spinner/Loading, Skeleton, IconButton) + `components/icons.tsx` + dev-only `/styleguide` (production'da 404 doğrulandı). Yeni bağımlılık yok. `npm run check` yeşil (25 test).
- Yeni token'lar `globals.css` + `DESIGN-SYSTEM.md` §3: `--color-scrim`, adlı ölçüler (`--spacing-badge/chip/btn-pdp/…`, `--container-content/drawer`), `--text-11/13/15/17/28/32`, `--tracking-btn`, `--z-*`, hareket. `lucide-react` 1.x'te marka ikonları yok → Instagram/Google G/Visa/Maestro/Mastercard özel tek renkli SVG.
- Tuzak: `tailwind-merge` özel `text-NN` boyutlarını renk sanıp siliyordu → `cn()` `extendTailwindMerge` ile düzeltildi (`utils.test.ts`). Yeni `--text-N` token'ı eklenirse `src/lib/utils.ts` listesine de eklenmeli. Native `<dialog>` modal'ı UA `inset:0` verir → Drawer'da `left-auto` şart.
- visual-qa (styleguide ↔ wf-10 + dilimler): P0 yok; P1 4 kalem kapatıldı. Bilinçli sapma: PDP buton etiketi 14 → 16 px/800 (referansta ≈ 86 px genişlik; DS güncellendi), UnderlineInput 32 px (referans yoğunluğu). Açık P2: checkbox radius 4 (ref ≈ 6), eski fiyat ağırlığı 400 (ref ≈ 500), çekmece demosunda "Ödeme adımına git" ikonu yok (Faz 8'de eklenecek).
- Her varyant kendi yüzeyinde sınanır (overlay/outline-pill/chip/rozet koyuda; drawer/checkout/select/switch açıkta); açık yüzeyde odak halkası `data-surface="light"` ile koyulaşır.
- **Faz 3 (2026-11-07):** `(shop)` route grubu + `src/components/layout` (Header, MegaMenu, MobileMenu, HeaderActions, Footer, Logo); `navigation.ts` G3 ağacı (yer tutucu etiket/alt öğe) + `footerColumns`; tek DOM header: ≥1440 logo ortada/bölünmüş nav, 1024–1439 logo solda, <1024 hamburger (64 px). Yeni bağımlılık yok; `npm run check`, `build` ve `e2e/layout.spec.ts` (3 proje, 15 test) yeşil.
- Yeni token'lar (`DESIGN-SYSTEM.md` §3): `--spacing-header(-mobile/-gutter)`, `--spacing-nav-gap`, `--container-footer-col(-wide)`, `--container-mega/menu`, `--text-16`, `--animate-menu-in`. Mega menü "disclosure" deseni: hover-intent 150 ms, Enter/Space, Esc (odak tetikleyiciye döner), ↑↓, →/← alt panel. Mobil menü ve boş sepet çekmecesi gövdesi REF-YOK/türetildi; çekmece başlığı 20 px, `drawer` buton etiketi 16/800 (ref 09 ölçümü).
- visual-qa: P0 yok; P1'ler (nav/ikon hizası, sağ nav boşluğu, footer ızgarası, başlık→link aralığı, dolu sepet ikonu, buton etiketi, çekmece dikey düzeni) kapatıldı. Açık P2: Instagram ikonu (`siteConfig.social.instagram` boş → render edilmez), ödeme ikonları tek renkli (Faz 2 kararı), mega panel genişliği 188 (ref ≈170), mobil menü açıkken header ikonlarının kenarda görünmesi, nav öğe aralığı ±5 px.
- Tuzak: sayfa taşıyınca eski `.next/dev/types` `tsc`'yi kırar → `next dev` çalıştırınca yenilenir (ya da `.next/dev/types` sil). Kullanıcı ikonu `/giris`'e gider (Faz 9'a kadar 404); arama ikonu inert (Faz 6).
- **Faz 4 (2026-11-07):** Neon'da `db:migrate` (pooler URL ile de çalıştı) ve `db:seed` (2 kez; 6 koleksiyon · 13 kategori · 30 ürün · 128 varyant · 90 görsel · 131 yorum, sayılar aynı) uygulandı; `src/server/*` gerçek DB'de duman testinden geçti (sayfalama, filtre/facet, PDP, DRAFT gizleme, aksan duyarsız + yazım toleranslı arama, trigram indeks planı, `order_number_seq`). Arama düzeltmesi: kelime bazlı `<%` operatörü (`%` uzun adlarda yazım hatasını yakalamıyordu). Kod tarafı: `prisma/schema.prisma` (DATA-MODEL birebir), elle derlenmiş `prisma/migrations/20261107000000_init` (unaccent + pg_trgm, `immutable_unaccent`, ad trigram GIN indeksi, `order_number_seq`), `prisma.config.ts`, `db:*` script'leri, `src/lib/{env,pricing,facets}.ts`, `src/server/*` (`server-only` → istemciden import build'i kırıyor, doğrulandı), idempotent seed + `catalog.ts` (saf, testli). `check` ve `build` yeşil.
- Not: `pg` `sslmode=require` için gelecek sürümde davranış değişikliği uyarısı basıyor (zararsız; istenirse `sslmode=verify-full`). Tuzak: `.env` olmadan `prisma validate/generate` da `DATABASE_URL` ister (config `env()` fırlatır). Varsayımlar: kargo ücreti `SHIPPING_FEE_MINOR` = ₺49,90 (`config/shipping.ts`), eşik "üzerinde" ücretsiz; `cok-satan` sıralaması şimdilik değerlendirme adedi; seed'deki 30. ürün DRAFT (liste filtresini sınamak için).
- **Faz 5 (2026-11-07):** Ana sayfa `(shop)/page.tsx` (ISR 300 sn): duyuru marquee → hero (Embla, 6 sn otomatik, hover/odak/reduced-motion'da durur) → promosyon marquee → 4'lü ürün carousel → yorumlar (puan hapı + 3'lü carousel) → hikâye → koleksiyon karoları → güven satırı; tek `h1` + Organization JSON-LD. Yeni: `src/components/shop/*` (ProductCard, HeroSlider, ProductCarousel, ReviewSection/Carousel/Card, CollectionGrid, StorySection, TrustRow, ShopImage, `use-carousel`), `src/server/home.ts`, `src/lib/reviews.ts` (+test), `e2e/home.spec.ts`, 3 hero yer tutucusu. `embla-carousel-react@8.6.0` kullanıcı onayıyla kuruldu (STACK-LOCK'ta işlendi; autoplay eklentisi yok). `check` (66 test), `build`, `e2e` (30 test, 3 proje) yeşil.
- visual-qa (1919/1138/413): P0 yok; 11 P1 kapatıldı (SATIN AL 195×38, puan hapı 220×54, yorum/hikâye/karo dikey ritmi, karo oranı ≈ 4:5 + 32 px satır boşluğu — ekran görüntüsü kazandı, güven satırı 840 px). Tuzaklar: Tailwind `w-*` `--spacing-*` okur, 195/220 gibi genişlikler `--container-*`'ta → `w-(--container-x)`; global `h1–h4 { line-height:1.2 }` utility'leri ezer → `leading-[21px]!`; Embla kökü `relative overflow-hidden` olmalı (yoksa `sr-only` absolute içerik kırpılmadan yatay taşma yapar). Header'daki 2 px'lik eski taşma `overflow-x-clip` ile kapatıldı.
- **Faz 6 (2026-11-08):** `/kategori/[...slug]`, `/koleksiyon/[slug]`, `/ara` + `/api/urunler` (sonsuz kaydırma) + `/api/ara` (canlı arama, zod'lu). Ortak `ListingPage` (SIDEBAR/WIDE), `ListingCard`, `FilterPanel` (+ mobil alt sayfa, `Drawer side="bottom"`), `SortMenu`, `ProductGrid`, header `SearchPanel` (dinamik yüklenir). Saf mantık `src/lib/listing.ts` + `slug.ts` (testli). `check` (80 test), `build`, `e2e` (63 test, 3 proje) yeşil; yeni bağımlılık yok.
- Veri: `Category.imageAspect` (additive migrasyon `20261108000000_…` Neon'a uygulandı; Giyim ağacı SQUARE) · seed'e 10 Giyim ürünü eklendi (40 ürün; sonsuz kaydırma için > 24) · kart DTO'ya `sizeCount`/`colorCount` · renk URL'i slug (`?renk=siyah`). Sonsuz kaydırma: `?sayfa=n` sunucuda n×24 basar, yüklendikçe `replaceState` → geri tuşu aynı listeyi verir (sessionStorage yok). Filtreli/sıralı/`sayfa>1`/arama URL'leri `noindex,follow`, kanonik temiz URL, ItemList JSON-LD.
- visual-qa (1919/1138/413): P0 yok; 11 P1 kapatıldı (filtre/ızgara ofsetleri, sütun 204.5 kare/adım 220/gap 16, kart içi ritim, fiyat 18/800, Tükendi etiketi 13 px, Takı'da sıralama başlık satırında, arama paneli ritmi + çift ✕, mobil "Sonuçları göster (N)"). Bilinçli: "Şort Beden" özellik grubu yok (modelde attribute yok); tek seçenekli facet grubu gizlenir; liste kartında SEPETE EKLE yok. Açık P2: 1919 px ve mobil düzenleri REF-YOK, canlı sonuç görseli 4:3, arama girdisinde odak halkası + alt çizgi, JS bütçesi bu fazda ölçülmedi.
- Tuzak: `prisma generate` sonrası çalışan `next dev` eski Prisma client'ı tutar ("Unknown field imageAspect") → dev sunucusunu yeniden başlat. e2e'yi `next start -p 3001` üzerinde koşmak için `E2E_BASE_URL=http://localhost:3001 npm run e2e`.
- **Açık / bilinçli:** JS bütçesi (< 180 KB gz) ÖLÇÜLDÜ: ana sayfa ≈ 210 KB gz; boş sayfa çerçevesi (Next 16 + React 19) tek başına ≈ 175 KB, ana sayfanın eklediği ≈ 35 KB (header ≈ 10, Embla ≈ 10, kendi client kodu ≈ 16) → kriter bu yöntemle karşılanmadı, karar kullanıcıda. Hero/yorum görselleri, metinler, wordmark yer tutucu; SEPETE EKLE Faz 8'e kadar PDP'ye (Faz 7) gider, `/koleksiyon/*` Faz 6'da dolacak. P2: 1919 px'te ürün kartları 453 px (ref yalnız 1138'de ölçülü), yeni fiyat 18/800 vs ref ≈ 93 px genişlik, yıldız 16 vs ≈ 17–18 px, yorum noktaları adımı 24 vs 18, 413 px düzeni REF-YOK türetildi.
