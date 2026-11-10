# DESIGN-SYSTEM — Referans sitenin ölçülmüş tasarım dili

Kaynak: `reference/full/*` ekran görüntüleri. **Ölçüldü** = piksel örneklemesi ile çıkarılan değer.
**Tahmin** = gözle/yaklaşık; `design-extractor` ajanı ile canlı referans sitede (DevTools / Playwright
computed style) doğrulanmalı. Referans genişlikler: **1919 px** (geniş masaüstü), **1138 px**
(dizüstü), **413 px** (mobil).

## 1. Renkler

### Koyu yüzeyler (sitenin genel teması)
| Token | Değer | Kullanım | Doğruluk |
|---|---|---|---|
| `--color-bg` | `#080b0b` | Sayfa zemini (liste, PDP, giriş, footer). Sepet sayfasında `#090a0c` ölçüldü — tek token kullan | ölçüldü |
| `--color-header` | `#000000` | Header çubuğu, mega menü paneli, "Tükendi" etiketi | ölçüldü |
| `--color-fg` | `#ffffff` | Ana metin, ikonlar, 1px çerçeveler | ölçüldü |
| `--color-fg-muted` | `#9a9a9a` | "Fiyat:", "Ürün Kodu:", eski fiyat (üstü çizili), yardımcı metin | tahmin |
| `--color-line` | `#e3e4e6` | Sepet ayırıcı çizgi (hr) | ölçüldü |
| `--color-line-strong` | `#ebecee` | Sipariş özeti kutusu 1px çerçeve | ölçüldü |
| `--color-field-line` | `#53585d` | Giriş formu alt çizgisi (underline input) | ölçüldü |
| `--color-star` | `#f7c603` | Yıldızlar (liste, ana sayfa, PDP üst puan satırı) | ölçüldü |
| `--color-star-review` | `#ffffff` | PDP "Yorumlar" bölümündeki yıldızlar (18 px dolu) — REFERENCE-NOTES B1 | ölçüldü |
| `--color-danger` | `#ef103e` | PDP "%10" indirim rozeti, form zorunlu yıldızı (önerilen) | ölçüldü (rozet) |
| `--color-header-line` | `#1f2121` | Header alt 1 px çizgisi | ölçüldü |
| `--color-surface-2` | `#151717` | Yorum kartı zemini | ölçüldü |
| `--color-surface-line` | `#2d2f2f` | Yorum kartı 1 px çerçevesi | ölçüldü |
| `--color-pill` | `#212424` | "Savaşçıların Tercihi" puan hapı zemini | ölçüldü |
| `--color-dot-off` | `#464848` | Pasif sayfalama noktası (yorum carousel) | ölçüldü |
| `--color-review-text` | `#bbbcbc` | Yorum kartı metni | ölçüldü |
| `--color-btn-dark` | `#292730` | PDP galeri ‹ › kare butonları | ölçüldü |
| `--color-tile-btn` | `#232323` | Koleksiyon karosu "SATIN AL" çubuğu | ölçüldü |
| `--color-strip` | `#ffffff` | Beyaz kayan şeritler (marquee), metin `#000` | ölçüldü |
| `--color-soldout-wash` | `#848585` | Tükenen ürün görselinin üstündeki gri yıkama (≈ %50 beyaz örtü) | ölçüldü |

### Açık yüzeyler
| Token | Değer | Kullanım | Doğruluk |
|---|---|---|---|
| `--color-drawer-bg` | `#ffffff` | Sepet çekmecesi zemini | ölçüldü |
| `--color-drawer-fg` | `#090a0c` | Çekmece metni, "ALIŞVERİŞE BAŞLA" buton zemini | ölçüldü |
| `--color-drawer-line` | `#dfdfdf` | Çekmece ayırıcıları | ölçüldü |
| `--color-drawer-bar` | `#f4f4f6` | "ÖDEME ADIMINA GİT" çubuğu | ölçüldü |
| `--color-drawer-icon` | `#cecece` | Boş sepet ikonu | ölçüldü |
| `--color-card` | `#f9f9f9` | PDP çapraz satış iç kartı (beyaz kart, koyu metin). Spartan ekranında `#c7c7c7` görünmesinin nedeni çekmece örtüsü (≈ %20 siyah) | ölçüldü |
| `--color-card-border` | `#dad8e3` | Çapraz satış dış kutusu 1 px çerçevesi (radius ≈ 4 px), iç kart radius ≈ 8 px | ölçüldü |
| `--color-chip-soldout` | `#f4f4f5` | Tükenmiş beden çipi zemini (açık gri + çapraz çizgi + soluk metin) | ölçüldü |
| `--color-toggle-off` | `#e8e8e8` | Anahtar (switch) kapalı iz rengi | ölçüldü |
| `--color-co-bg` | `#ffffff` | Ödeme (checkout) sol sütun/ girdiler | ölçüldü |
| `--color-co-panel` | `#f7f7f9` | Ödeme sağ özet paneli, "Yeni adres" kartı zemini | ölçüldü |
| `--color-co-primary` | `#272727` | Ödeme butonları ("Uygula", "Kargo ile Devam Et"), seçili kart çerçevesi | ölçüldü |
| `--color-co-muted` | `#8a8b94` | Ödeme placeholder / ikincil metin | ölçüldü |

### Ürün vurgu rengi (accent) — ürüne/koleksiyona göre DEĞİŞİR
PDP'deki iki ana buton ürünün temasını taşır. Veritabanında `Product.accentHex` tutulur.
| Örnek | "HEMEN AL" (accent) | "SEPETE EKLE" (koyu) |
|---|---|---|
| Spartan (kırmızı) | `#842215` | `#47160f` |
| Kheshig (turkuaz) | `#46afa1` | `#2b675f` |

Türetme: `SEPETE EKLE = accent'in siyahla %40–45 karışımı` (`color-mix(in srgb, var(--accent) 57%, black)`).
Varsayılan accent (ürün tanımsızsa): `#842215`. Buton metni her zaman `#ffffff`.
İndirim rozeti çapraz satış kartında accent rengini alır (`%30`).

## 2. Tipografi
- **Font: Poppins** (görsel eşleşme yüksek — canlı sitede DevTools → Computed ile doğrula).
  `next/font/google`: subsets `latin` + `latin-ext` (ş ğ İ ı için şart), ağırlıklar 300–800, `display: swap`.
- Satır yüksekliği genel 1.4; başlıklar 1.2.

| Rol | Boyut (1919) | Ağırlık | Not |
|---|---|---|---|
| Nav öğesi | 17 px (1138: 16) | 600 | beyaz, ▾ ikonlu |
| Sayfa başlığı "Giyim" | 32 px | 500 | sola hizalı |
| Sayfa başlığı "TAKI" | 28 px | 800 | ortalı, BÜYÜK HARF |
| "Sepetim ( 1 )" | 24 px | 700 | |
| Bölüm başlığı (Ana sayfa) | 20 px ("Savaşçıların Tercihi") · 24 px/800 büyük harf (hikâye başlığı) | 700–800 | ortalı; hikâye paragrafı 15 px/600, satır yüksekliği 30 px, genişlik ≈ 500 px |
| Ürün markası | 15–16 px | 700 | kart üstünde "Marka" |
| Ürün adı | 15 px | 400 | satır yüksekliği 21 px, en çok 2 satır |
| Fiyat | liste 17 px/700 · ana sayfa kartı 18 px/800 | 700–800 | eski fiyat 15–16 px, üstü çizili; rozet solda 38×38 |
| Buton etiketi | 14 px (kart üstü 11–12) | 700 | BÜYÜK HARF, letter-spacing .02em |
| Footer başlığı | 18 px | 600 | |
| Footer link | 14 px | 400 | |
| Telif | 12 px | 400 | |
Boyutlar ±1 px tahmindir; `design-extractor` ile kesinleştir.

## 3. Boşluk, ızgara, şekil
- **Header:** yükseklik **80 px**, sticky, zemin `#000`, altta 1 px `--color-header-line`. Ikonlar (arama, kullanıcı, sepet) 24 px; sepet
  ikonunda sağ üstte küçük sayı rozeti (üst indis gibi).
- **İçerik konteyneri** (sepet, PDP, giriş, ödeme): ortalı, `max-width ≈ 1483 px`
  (1919 px'te iki yanda ≈ 218 px boşluk). 1138 px'te yan boşluk 15–65 px arası.
- **Tam genişlik** (liste, ana sayfa): yan iç boşluk 12–16 px.
- **Ürün ızgarası:** ≥1024: 4 sütun · 768: 3 · <640: 2.
  *Sidebar düzeni (Giyim, 1138 px):* filtre sütunu x=16–250, ızgara x=272'den başlar, sütun adımı ≈ 220 px;
  görsel kutusu ≈ 201×204 (≈ 1:1), poster `object-fit: contain` ile ortalanır (≈ 137×204); satır adımı ≈ 360 px.
  *Wide düzeni (TAKI):* 12 px kenar, 265 px sütun, 24 px boşluk, görsel 2:3 tam kaplama (265×398).
- **Ana sayfa ürün satırı:** 4 sütun × 260 px, sütun boşluğu 25 px, kenar 12 px (1138 px'te ölçüldü).
- **Ana sayfa koleksiyon karoları:** 3 sütun × ≈ 375 px, boşluk 10 px (yatay) · 32 px (dikey), kenar 5 px, oran ≈ 4:5 (≈ 375×468, satır adımı 500).
- **Köşe yarıçapı:** butonlar, girdiler, beden çipleri, rozetler, ürün kartları **0 px (keskin)**.
  Yuvarlak olanlar: puan hapı (pill), "Google ile giriş" (pill), yorum kartı **14 px** (görsel 10 px), çapraz satış dış kutusu 4 px / iç kart 8 px,
  hero ok butonları ≈ 6 px, yorum carousel ok butonları (44 px daire), anahtar (pill), daire logo (giriş sayfası).
- **Radius token'ları** (`globals.css`, `rounded-*`): `pill` 9999 · `review` 14 · `media` 10 · `arrow` 6 · `box` 4 · `inner` 8 ·
  `co` 8 (**yalnızca ödeme sayfası**: girdiler, "Yeni adres" kartı, birincil buton — REFERENCE-NOTES B3). Varsayılan 0.
- **Çerçeve:** 1 px beyaz (`--color-fg`) — beden çipleri, sipariş özeti, çapraz satış kutusu.
- **Gölge:** yok (düz tasarım). Çekmece arkasında ≈ %20 siyah örtü (Spartan ekranında beyaz `#f9f9f9` → `#c7c7c7`).
- **Faz 2 token'ları (`globals.css`):** `--color-scrim` (rgb 0 0 0 / .2, çekmece örtüsü) ·
  ölçüler `--spacing-badge 38` · `chip 50` · `chip-wide 60` · `btn-pdp 54` · `btn-overlay 42` · `btn-drawer 48` · `field-co 56` · `strip 32` · `hit 44` · `hero-arrow 50` · yazı aralığı `--tracking-btn .02em` ·
  `--container-content 1483` (`max-w-content`) · `--container-drawer 410` (`max-w-drawer`) ·
  **Faz 3:** `--spacing-header 80` · `header-mobile 64` · `--spacing-header-gutter` (`clamp(64px, 32.15vw − 399px, 218px)`, yalnız `wide` header kenarı) ·
  `--spacing-nav-gap` (`clamp(0, 19.2vw − 258px, 110px)`, sağ nav ↔ ikonlar) · `--container-footer-col 210` / `-wide 275` (footer sütun adımı: lg / ≥1440) ·
  `--container-mega 164` (mega panel min-genişlik) · `--container-menu 82%` (mobil menü çekmecesi) · `--text-16` (nav, <1440) ·
  yazı boyutları `--text-11/13/15/16/17/28/32` (`text-13` …) · hareket `--animate-marquee/drawer-in/fade-in` ·
  z-sırası `--z-header 40 · mega 50 · scrim 60 · drawer 70 · modal 80 · toast 90` (`z-(--z-drawer)`).
- **Faz 6 token'ları (listeleme/arama):** `--spacing-filter-chip 40` · `--spacing-filter-gap 21` (filtre sütunu ↔ ızgara) · `--container-filter 235` ·
  `--container-search 800` · `--spacing-search-panel 480` · `--spacing-search-input 56` · hareket `--animate-sheet-in` (alt sayfa). Yeni bir `--text-N` eklenmedi.
  Düzen: SIDEBAR ızgarası 2 / 3 (md) / 4 (lg) sütun, md+ yatay boşluk 20 px; WIDE 2 / 3 / 4 / 5 (≥1440), md+ yatay boşluk 24 px, kenar 12 px; dikey boşluk 32 px.
  Filtre çipi seçili durumu (REF-YOK): dolu beyaz zemin + siyah metin (açık yüzeyde tersi). Sıralama menüsü (REF-YOK): 14/500 sade metin, açılır liste `--color-header` zemin + 1 px `--color-header-line`.
- **Faz 7 token'ları (PDP):** `--container-thumbs 110` (galeri küçük resim şeridi, `lg:grid-cols-[var(--container-thumbs)_1fr]`) · `--container-pdp-info 350` (bilgi paneli taban genişliği; düzen `[2fr_minmax(350px,1fr)]`, boşluk 40 px — ölçülen 1138 px oranı ≈ 2:1, PAGES-SPEC'teki 55/45'in yerine geçer) · hareket `--animate-shake` ("Beden seçin" titremesi, reduced-motion'da kapanır). Yeni `--text-N` eklenmedi.
  **`.prose-pdp`** (globals.css): açıklama HTML'i için `.accent` (accent'in %60'ı beyazla açılmış → koyu zeminde okunur) ve `.warn` (`--color-danger`, italik) sınıfları; inline renk yok (sanitize listesi yalnız bu iki sınıfa izin verir).
  **Seçili beden** mevcut `SizeChip` stilini korur (çerçevesiz, kalın metin, siyah zemin — ref 06 XS). **SEPETE EKLE** rengi `color-mix(accent 57%, black)`: Spartan için (75,19,12) ↔ ref #47160f (71,22,15), kanal başına ≤ 7 birim (P2, bilinçli).
- **Faz 8 token'ları (sepet):** `--spacing-cart-thumb-w/h 43/60` (çekmece satır görseli) · `--spacing-cart-thumb-page-w/h 54/80` (`/sepet`) · `--spacing-drawer-bar 54` ("ÖDEME ADIMINA GİT" çubuğu) · `--spacing-drawer-total 75` (siyah "Toplam / SEPETE GİT" çubuğu) · `--container-cart-summary 462` (sipariş özeti, `lg:grid-cols-[1fr_var(--container-cart-summary)]`). Yeni `--text-N` yok.
  Buton varyantı `inverse` (koyu yüzeyde beyaz tam genişlik; `/sepet` boş durum, REF-YOK). Açık çekmece içindeki siyah alt çubuk `data-surface="dark"` taşır → odak halkası beyaz kalır (`globals.css`). Satır uyarıları (tükendi / adet güncellendi / fiyat güncellendi) `--color-danger`, 13 px/500. **REF-YOK, türetildi:** mobil `/sepet` düzeni (özet kutusu satırların altında), boş `/sepet`, "Düzenle" satır içi beden `<select>` + "Rengi değiştirmek için ürün sayfasına git" bağlantısı, ana sayfa kartı hızlı beden seçici paneli (`QuickAdd`).
- **Faz 9 token'ları (giriş / hesap):** `--container-auth-form 263` (sol form sütunu, wf-08 A2) · `--container-auth-circle 630` (marka dairesi Ø, A4; < 1024 px'te gizli) · `--container-account 960` (hesap okuma genişliği, REF-YOK) · `--text-26` (sekmeler; `src/lib/utils.ts` listesine de eklendi).
- **Faz 10 token'ları (ödeme, ref 11 / wf-09):** `--container-co-col 577` (yarım sütun iç genişliği: sol `pl 20 + 493 + pr 64`, sağ `pl 64 + 493 + pr 20`; ≥ 1024 px'te iki eşit sütun, sağ yarı `--color-co-panel` tam boy degrade + `sticky`) · `--container-legal 800` (yasal yer tutucu sayfaların okuma sütunu) · `--color-co-subtle #6b6c75` (ödeme yardımcı METİN rengi: beyaz ve `#f7f7f9` üstünde ≥ 4.5:1 — axe `color-contrast`; ref'teki `--color-co-muted #8a8b94` yalnız placeholder ve ikonda kalır). `--spacing-co-header 67` (üst logo çubuğu sabit yüksekliği; sağ panel `min-h-[calc(100dvh − 67px)]`) · `--spacing-co-thumb-h 64` (özet satır görseli 43×64) · `--color-co-danger #d10f37` (açık yüzeyde hata METNİ, AA ≥ 4.5:1; koyu yüzeyde `--color-danger`). Yeni `--text-N` yok (`text-11/13/15/28` yeterli).
  **Ödeme ölçüleri (visual-qa, ref 11; logo çubuğu 67 px hesaba katılarak):** özet satırı: panel üstü → görsel üstü 74, görsel 43×64, satır `pl 10`, görsel → metin 27, adet rozeti merkezi görsel sağ kenarının 10 px dışında / üst kenarda, görsel altı → ilk çizgi 40; Ara Toplam satırı ≈ 73 px. Sol: indirim girdisi altı → adım dairesi üstü ≈ 25; "Yeni Adres" satırı 56 (+ 2 px çerçeve → ilk girdi 58); telefon kutusu 56 px (iç giriş 28); telefon → "adresi kaydet" onayı merkezi 48, → Adres Başlığı girdisi üstü 76, onay yazısı 15 px. İndirim 0 iken "İndirim" satırı gizlenir; Adım 2'de Kargo ücreti özet panele yansır; il/ilçe boşken placeholder rengi `--color-co-muted`.
  **Ödeme düzeni (REF-YOK türetmeler işaretli):** adım rozeti 32 px daire (aktif/tamamlanan `co-primary` + beyaz, gelecek `line`), adım içeriği `pl-12` (ref: kart x=68), seçili radyo kartı 2 px `co-primary` + radius `co`, "Yeni Adres" kartı zemini `co-panel` (girdiler beyaz). Tamamlanan adım = özet + "Düzenle". Telefon alanı: üstte küçük etiket + TR bayrağı + `+90` + 10 hane (kayan etiket). **Mobil < 1024 (REF-YOK):** üstte kapalı "Sipariş özetini göster ⌄ ₺ toplam" çubuğu (tek DOM, `aria-expanded`), altında işlem sütunu. Sonuç sayfaları (REF-YOK): ✔/✕ 56 px daire + 28/600 başlık + koyu "Tekrar Dene" (`checkout` varyantı) ve çerçeveli "Sepete dön". Üstte yalnız logo (`invert` ile koyu), header/footer/mega menü yok; `data-surface="light"`.
  Sekmeler iki ayrı rota (`/giris`, `/uye-ol`): aktif sekme `h1` 26/800, diğeri bağlantı 26/300. "Üye Girişi" gönder düğmesi referanstaki gibi zemin/çerçevesiz kalın 18 px metin (`submitClass`). **REF-YOK, türetildi:** `/uye-ol` alanları ve onay kutuları, `/parolami-unuttum`, `/parola-sifirla`, tüm `/hesabim/*` (sekme gezintisi, adres kartları = `--color-surface-2` + `--color-surface-line`, profil/şifre formları), mobil düzen (form tek sütun, daire yok).
- **Faz 11 token'ları (yönetim paneli, REF-YOK — tamamı türetildi):** `--container-admin 1280` (içerik azami genişliği, `max-w-(--container-admin)`) · `--spacing-admin-nav 240` (≥ 1024 px sol menü sütunu) · `--spacing-admin-field 44` (`h-admin-field`: form girdisi, dokunma hedefi). Yeni `--text-N` yok. Düzen: ≥ 1024 px sol dikey menü (sticky, tam yükseklik), altında üstte yatay kaydırılan sekmeler; tablolar `overflow-x-auto` bölgesinde (`role=region`, klavyeyle odaklanır); kaydet çubuğu `sticky bottom-0`. Bileşenler `src/components/admin/*` (alanlar `ui/field` ailesinden AYRI: koyu yüzey, görünür etiket, `border-field-line`). Buton varyantları `admin` · `admin-outline` · `admin-danger` · `admin-ghost` (h-10, köşe 0). Durum rozeti renkle tek başına anlam taşımaz (metin her zaman var): `warn` = `--color-star` çerçeve, `danger` = `--color-danger`, `strong` = beyaz dolgu. Devre dışı gezinti öğeleri `opacity` yerine `text-fg-muted` (axe color-contrast). Tuzak: React 19 `<form action>` formu gönderimden sonra SIFIRLAR → kontrollü radyo/onay kutuları görsel olarak boşalır; kontrollü formlar `onSubmit` + `startTransition(() => action(formData))` ile elle gönderilir (`OrderTransitionForm`, `ProductForm`).
- **Faz 5 token'ları (ana sayfa):** `--spacing-card-gap 25` (ürün satırı; kart genişliği `(100% − 3·25) / 4` → 1138 px'te ≈ 260) · `--container-review-card 340` · `rating-pill 220` · `tile-btn 195` · `story 500` ·
  `--spacing-rating-pill 54` · `review-img 140` · `tile-btn 38` · `hero-edge 35` (hero ok butonlarının kenar boşluğu) · `reviews-top 71` (puan hapı → kartlar) · `reviews-nav 60` (kartlar → oklar) · `--container-trust 840` (güven satırı).
  **Tuzak:** Tailwind `w-*`/`h-*` `--spacing-*` okur; 195/220 px gibi genişlikler `--container-*` altındadır → `w-(--container-tile-btn)` yaz (`max-w-*` doğrudan çalışır).
  **Karo oranı (Faz 5 visual-qa):** ref 1138 px'te karo ≈ 375×468 (≈ 4:5), satır boşluğu 32 px (adım 500) → `aspect-4/5` + `gap-y-8`; önceki "3:4" ekran görüntüsüyle düzeltildi.

## 4. Bileşen anatomisi
**Buton — PDP birincil:** tam genişlik, yükseklik ≈ 54 px, metin ortalı **16 px/800** BÜYÜK HARF
(Faz 2 visual-qa: referansta "HEMEN AL" metni ≈ 86 px geniş → 14 px değil 16 px; ekran görüntüsü kazanır),
zemin accent (HEMEN AL) ya da koyu accent (SEPETE EKLE). Hover: %8 aydınlat. Disabled: opacity .4.
**Buton — metin CTA:** zemin yok, "ALIŞVERİŞİ TAMAMLA ›" (kalın, büyük harf + chevron).
**Buton — çekmece:** tam genişlik, 48 px, etiket **16 px/800** (Faz 3 visual-qa: ref "ALIŞVERİŞE BAŞLA" ≈ 155 px geniş; çekmece başlığı da 20 px/700), zemin `--color-drawer-fg`, beyaz metin.
**Buton — kart üstü "SEPETE EKLE" (ana sayfa):** görselin hemen altında (1 px boşlukla) kart genişliğinde (260 px), beyaz zemin,
siyah 13 px/700 BÜYÜK HARF metin, yükseklik ≈ 42 px.
**Beden çipi (PDP):** 50×50 px (uzun etiketlerde 60×50), boşluk 8 px; mevcut beden: 1 px beyaz çerçeve + beyaz metin. Referansta tek mevcut beden (XS) çerçevesiz, kalın beyaz metinle görünür
(otomatik seçili durum olabilir — doğrula). **Tükenmiş beden:** zemin `--color-chip-soldout` (#f4f4f5), soluk metin, çipin köşegeninde ince çapraz çizgi, tıklanamaz.
**Filtre çipi (liste):** yükseklik 40 px, yatay boşluk 8 px, satır boşluğu 10 px, 1 px `#ececec` çerçeve; etiket 13 px/600 + adet `( 46 )` muted.
**İndirim rozeti (liste/ana sayfa):** beyaz kare 38×38, siyah 13 px/800 metin ("%8"); fiyat satırında solda, sağında iki satır (eski üstü çizili / yeni kalın).
**İndirim rozeti (PDP fiyatı):** siyah (`#000`) kare 38×38, beyaz metin. **PDP "Avantajlı Toplam" ve çapraz satış kartı:** `--color-danger` (#ef103e) zemin, beyaz metin.
**"Tükendi" etiketi:** görselin sağ üst köşesi, siyah zemin, beyaz 11 px metin; görsel gri yıkama alır.
**Derecelendirme:** 5 yıldız (`--color-star`, 14 px) + "(N değerlendirme)" 12 px muted.
**Fiyat satırı:** `[rozet] ~~eski~~ yeni` — yeni 15 px/700, eski 13 px muted çizili.
**PDP düzeni (1138 px):** küçük resim şeridi x=17–127 (110 px, ‹ ⌃ › üstte/altta), ana görsel x≈135–745 ve ‹ › kare butonlar (40×40, `--color-btn-dark`), bilgi paneli x≈785–1137 (≈ 350 px).
Başlık bloğu: marka 16/700, ad 20/400, yıldız 14 px + "121 değerlendirme" 13 px muted. "Beden" etiketi 15 px. Çapraz satış kutusu: başlık 24/500 "Çorapta %30 İndirim!", iç kart `--color-card` (ürün küçük görseli 80×80 çerçeveli, ad 14 koyu, anahtar sağ üstte, kırmızı %30 rozeti, eski/yeni fiyat, "Çorap Beden" etiketi + `select` 40-46).
**Girdi (underline):** üstte etiket (+ kırmızı `*`), altında 1 px `--color-field-line` çizgi, odakta beyaz;
parola alanında göz ikonu. Ödeme sayfasında farklı: beyaz zemin, 1 px açık gri çerçeve, yükseklik ≈ 56 px.
**Ayırıcı "ya da":** 1 px beyaz çizgi + ortada beyaz zeminli küçük etiket.
**Google butonu:** pill, 1 px beyaz çerçeve, G ikonu + "Google ile giriş yap".
**Accordion:** başlık satırı + sağda `—`/`+` ya da chevron, ince ayırıcı.
**Mega menü:** zemin `#000`, 1 px koyu kenar, öğeler 15 px/500, dikey padding 8 px; alt menüsü olan öğede `›`,
yana açılan alt panel. Kolonlar: Koleksiyonlar (liste, 7 öğe `›`lı), Takı, Giyim, Kozmetik & Sağlık, Aksesuar & Misc.
**Marquee (kayan şerit):** BEYAZ zemin (`--color-strip`), siyah BÜYÜK HARF 16 px/500 metin, yükseklik 32 px, sonsuz sola kayma (~30 sn), hover'da duraklar.
Yalnızca **ana sayfada**, iki adet: header'ın hemen altında (duyuru) ve hero'nun altında (promosyon). Diğer sayfalarda yok.
**Çekmece (sepet):** sağdan kayar, masaüstünde ≈ 410 px, mobilde %100; arka planda ≈ %20 siyah örtü; üstte "Sepetim ( N )" 18 px/700 + ✕;
satırlar; altta sabit: `ÖDEME ADIMINA GİT` çubuğu (`--color-drawer-bar`, ikonlu) ve siyah alt çubuk
(`Toplam ₺…` solda, `SEPETE GİT ›` sağda). Boş durum: gri sepet ikonu + `ALIŞVERİŞE BAŞLA`.
**Footer:** 4 link sütunu (Koleksiyonlar · Hesabım · Hakkımızda · Destek) + sağda büyük logo;
altta Instagram ikonu (sol), Visa/Maestro/Mastercard (sağ), telif satırı.
**Yorum kartı (ana sayfa):** 340 px genişlik, boşluk 20 px, iç boşluk 20 px, zemin `--color-surface-2`, 1 px `--color-surface-line`, radius 14 px; ad 15 px/600, yıldız 14 px,
"☑ Satın aldı" 12 px, görsel 298×140 (radius 10), 2 satır metin `--color-review-text` (ellipsis). Üstte "Savaşçıların Tercihi" + hap (220×54, `--color-pill`, 5 yıldız | **4.8**).
Altta ‹ ● ● ● ● › (44 px siyah yuvarlak oklar, aktif nokta beyaz 12 px, pasif `--color-dot-off`).
**Hero:** oran ≈ 2.2:1 (1138×518); ‹ › kare 50×50 siyah butonlar (radius 6, kenardan 35 px), altta 8 px beyaz noktalar (aktif = koyu 32×8 hap), 20 nokta sağlanabilir.
**Koleksiyon karosu:** koyu degrade zemin + ortada wordmark görseli; altta alt-ortada yapışık "SATIN AL" çubuğu 195×38, `--color-tile-btn`, beyaz 14 px/700.
**Ürün kartı alt bilgisi (ana sayfa):** marka 16/700 · ad 15 · yıldızlar 16 px + "N değerlendirme" 13 px · rozet+fiyat satırı.
**Skeleton / yükleniyor:** liste sonunda ortalı "Yükleniyor" + dönen ikon.
**Görsel yer tutucu:** blur (LQIP) — referansta lazy görseller bulanık gelir.

## 5. Duyarlı davranış
Tailwind kırılımları: `sm 640 · md 768 · lg 1024 · xl 1280 · wide 1440`.
- **≥ 1440 (wide):** logo ORTADA; nav ikiye bölünür — sol: Anasayfa · Koleksiyonlar · Takı · Giyim;
  sağ: Kozmetik & Sağlık · Aksesuar & Misc.; ikonlar en sağda.
- **1024–1439:** logo SOLDA, nav tek sıra (Kozmetik & Sağlık gibi uzun öğeler iki satıra kırılabilir — referansta böyle).
- **< 1024:** hamburger + ortalı logo + ikonlar; header yüksekliği **64 px**. *(Referans YOK — tasarım önerisi, `wireframes/wf-11`.)*
- Liste filtre sütunu < 1024'te "Filtrele" butonuyla açılan alt sayfaya dönüşür *(REF-YOK)*.
- PDP < 768'de galeri üstte yatay kaydırmalı, bilgi altta.

## 6. Etkileşim ve hareket
- Header sticky; scroll'da yükseklik değişmez.
- "SEPETE EKLE" → çekmece sağdan açılır (≈ 250 ms ease-out), sepet rozeti güncellenir.
- Listeleme: sonsuz kaydırma (sayfa sonunda "Yükleniyor"); filtre değişince URL parametresi güncellenir.
- PDP galeri: sol dikey küçük resimler (yukarı/aşağı oklu), ana görselde sol/sağ ok.
- Çapraz satış kutusu: anahtar (toggle) ile ekle/çıkar; "Avantajlı Toplam" canlı hesaplanır.
- Hareket kısaltma: `prefers-reduced-motion` → marquee ve geçişler kapanır.
- **Erişilebilirlik eki (referansta yok, EKLE):** görünür odak halkası (2 px beyaz, offset 2),
  `aria-label`'lar, çekmece/menü için odak tuzağı ve Esc ile kapatma.

## 7. Para ve sayı biçimi
Referans `₺ 1,249.00` / `₺1,249.00` (ABD gruplaması) kullanır. Varsayılan: **referansla aynı**.
Tek sabit (`MONEY_LOCALE_STYLE = "ref" | "tr"`) ile Türkçe biçime (`1.249,00 ₺`) geçilebilir.

## 8. Doğrulanması gerekenler (design-extractor)
Font ailesi · nav/başlık gerçek px değerleri · muted metin rengi · yorum kartı çerçeve/radius ·
mega menü kenar rengi · hover/odak durumları · header'ın 1440 px eşiği · animasyon süreleri.
