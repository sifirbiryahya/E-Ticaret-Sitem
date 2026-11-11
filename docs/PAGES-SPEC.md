# PAGES-SPEC — Sayfa sayfa spesifikasyon

Numaralar (G1, H2, P5…) `reference/wireframes/wf-*.png` üzerindeki işaretlerle birebir eşleşir.
"REF-YOK" = referans ekran görüntüsü yoktur; `DESIGN-SYSTEM.md` kurallarından türetilir.
Rotalar Türkçe slug kullanır (SEO + referansla uyum).

| Sayfa | Rota | Referans | Wireframe |
|---|---|---|---|
| Ana sayfa | `/` | 01-home | wf-02a, wf-02b |
| Koleksiyon / kategori listesi | `/koleksiyon/[slug]` · `/kategori/[...slug]` | 02, 03, 04, 05 | wf-03, wf-04 |
| Ürün detay | `/urun/[slug]` | 06, 07 | wf-05a, wf-05b |
| Sepet sayfası | `/sepet` | 08 | wf-06 |
| Sepet çekmecesi | (global bileşen) | 07, 09 | wf-07 |
| Giriş / Üye ol | `/giris` · `/uye-ol` | 10 | wf-08 |
| Ödeme | `/odeme` | 11 | wf-09 |
| Arama | `/ara?q=` + üst panel | REF-YOK | wf-12 |
| Mobil | tüm sayfalar | 09 (yalnız boş çekmece) | wf-11a, wf-11b |

---
## G — Global (her sayfada)  · ref: 12-header-megamenu, 08, 01
- **G1 Kayan şeritler:** YALNIZCA ana sayfada (H1, H3). Beyaz zemin, siyah büyük harf metin, 32 px. Diğer sayfalarda yok.
- **G2 Header:** 80 px, sticky, `#000`. ≥1440: `[Anasayfa · Koleksiyonlar▾ · Takı▾ · Giyim▾] [LOGO] [Kozmetik & Sağlık▾ · Aksesuar & Misc.▾] [🔍 👤 🛒n]`.
  1024–1439: logo solda. <1024: hamburger. Sepet ikonu → çekmeceyi açar; kullanıcı ikonu → `/giris` (girişliyse `/hesabim`); arama ikonu → arama paneli.
- **G3 Mega menü:** hover (masaüstü) / dokunma (mobil) ile açılır, 150 ms gecikmeli kapanır. İçerik `src/config/navigation.ts`'ten:
  Koleksiyonlar (Kheshig, Spartan, Berserkir, Ronin, Centurion, Crusader, Basic, Wildcats, Dead Series›, Spirit Animals›, Cyberpunk›, Steampunk›, New Warriors›, Oathbound›, Dark Tales›);
  Takı (Kolye›, Bileklik›, Yüzük›); Giyim (Tshirt›, Çorap›, Sweatshirt›, Forma/Jersey›, Boxer›, Şort›, Ceket›, Eşofman›, Zip Hoodie›);
  Kozmetik & Sağlık (Sakal Yağı›, Parfüm›, Bakım Barı/Sabun›, Kolonya›); Aksesuar & Misc. (Cüzdan›, Face & Neckwear›).
  *(Bunlar referans içerik; kendi kategorilerinle `navigation.ts`'te değiştirilir.)* `›` = alt panel.
- **G4 Footer:** 4 sütun: Koleksiyonlar (tüm koleksiyonlar) · Hesabım (Giriş Yap, Kayıt Ol) · Hakkımızda (İletişim, S.S.S, Blog) ·
  Destek (Kargo ve İade, Gizlilik Sözleşmesi, Kullanıcı Sözleşmesi, Mesafeli Satış Sözleşmesi) + sağda büyük logo.
  Alt satır: Instagram ikonu · ödeme logoları · "©{yıl} Tüm Hakları Saklıdır". Yıl dinamik.

## H — Ana sayfa  · ref: 01-home (slices s1–s6)
- **H1 Duyuru şeridi:** header'ın hemen altında, beyaz zemin, siyah BÜYÜK HARF 16 px/500, 32 px yükseklik, sürekli kayar (`siteConfig.announcements`).
- **H2 Hero slider:** tam genişlik, oran ≈ 2.2:1 (1138×518), otomatik oynat (6 sn), sol/sağ kare siyah ok butonları (50×50, kenardan 35 px), altta beyaz noktalar (aktif = koyu uzun hap). Her slayt: görsel + bağlantı. Embla.
- **H3 Promosyon şeridi:** hero'nun hemen altında ikinci beyaz marquee (`siteConfig.promoMarquee`), 32 px.
- **H4 Ürün carousel:** 4'lü satır (kart 260 px, boşluk 25, kenar 12); kartta görsel (2:3) + hemen altında tam genişlik beyaz "SEPETE EKLE" (42 px) (beden seçtirmek için hızlı seçici açar — ref'te yalnızca düğme var), marka, ad, yıldız + değerlendirme sayısı, `[%rozet] ~~eski~~ yeni`. Kaynak: `isFeatured` ürünler.
- **H5 Yorumlar "Savaşçıların Tercihi":** başlık + hap (ortalama puan "4.8" + yıldızlar); 3'lü carousel; kart: ad (A. kısaltması), yıldız, "✓ Satın aldı", yorum görseli, 2 satır metin + ellipsis (ekran görüntüsü kazandı, REFERENCE-NOTES C1); ok + nokta sayfalama. Kaynak: onaylı yorumlar.
- **H6 Marka hikâyesi:** ortalı büyük harf başlık + 6–8 satır ortalı kalın paragraf (dar, ≈ 60% genişlik). `siteConfig.story`.
- **H7 Koleksiyon ızgarası:** 3 sütun × N satır, boşluk 10 px, kenar 5 px, karo 3:4 (≈ 375×500); arka plan görseli + ortada wordmark + altta alt-ortada yapışık koyu "SATIN AL" çubuğu (195×38) → `/koleksiyon/[slug]`.
- **H8** Footer.
- Durumlar: veri yoksa bölüm render edilmez. SEO: tek `h1` (hero içinde görünmez/okunabilir), Organization JSON-LD.

## L — Listeleme (koleksiyon / kategori / arama)  · ref: 02, 03, 04, 05
- **L1 Başlık:** `h1`. Giyim tipi: sola hizalı 32 px/500. Takı tipi: ortalı BÜYÜK 28 px/800. Sayfa tipi `Category.layout = "sidebar" | "wide"`.
- **L2 Filtre sütunu** (yalnız `sidebar` tipinde, ≈ 235 px, sticky değil): açılır gruplar (başlıkta ⌃/⌄):
  **Beden** (çipler + adet: `S (52)`), **Renk** (`Siyah (11)`), **Şort Beden** (ürün özelliği: `Agility [XS/S/M]`…), `Filtreleri temizle`.
  Facet sayıları sunucuda hesaplanır; çoklu seçim; URL: `?beden=S,M&renk=siyah` (renk = ad slug'ı). `wide` tipinde filtre yok.
  **Faz 6 kararları:** "Şort Beden" gibi ürün-özelliği grubu kapsam dışı (veri modelinde attribute yok → yalnız Beden + Renk).
  Facet yokken sütun ve "Filtreleri temizle" yerinde kalır (REFERENCE-NOTES C2). Koleksiyon sayfaları `SIDEBAR` + 2:3; `/koleksiyon` → ana sayfa `#koleksiyonlar`.
  Sonsuz kaydırma: `?sayfa=n` sunucuda n×24 ürün basar (n ≤ 10); yüklendikçe `replaceState` ile güncellenir (geri tuşu konumu korunur). Liste kartında "SEPETE EKLE" yoktur.
- **L3 Ürün kartı:** görsel 2:3 (hover'da 2. görsel), marka, ad (2 satır), `[%rozet] ~~eski~~ yeni`, alt satır: `N Beden` / `2 Renk 10 Beden` / `3 Yüzük Renk 9 Yüzük Beden`; derecelendirme varsa yıldız + sayı.
  Tükendi: görsel gri yıkama + sağ üst siyah "Tükendi" etiketi; kart tıklanabilir kalır; fiyat görünür.
  Renk kardeşleri (aynı `groupKey`) listede ayrı kart olarak görünür ("… - Siyah", "… - Beyaz").
- **L4 Sonsuz kaydırma:** 24'lü sayfalar, IntersectionObserver ile yükle; sonda "Yükleniyor" + dönen ikon; hata → "Tekrar dene" butonu.
- Sıralama: referansta görünmüyor → REF-YOK; varsayılan "Öne çıkan", ek olarak "Fiyat ↑/↓, Yeni" seçici (sağ üst, sade metin menü).
- Boş sonuç: "Bu filtrelerle ürün bulunamadı." + `Filtreleri temizle`.
- SEO: `<link rel="canonical">`, filtreli URL'ler `noindex,follow`, ItemList JSON-LD, sayfalama için `?sayfa=`.

## P — Ürün detay (PDP)  · ref: 06-pdp-kheshig, 07-pdp-spartan
Düzen (≥1024): sol ≈ 55% galeri, sağ ≈ 45% bilgi paneli; üst boşluk 0 (header altından başlar).
- **P1 Küçük resim şeridi:** dikey, ≈ 110 px, üstte/altta ⌃⌄ oklar, aktif olan belirgin.
- **P2 Ana görsel:** büyük, sol/sağ ok; tıklayınca lightbox (REF-YOK); mobilde kaydırma.
- **P3 Marka · ad · puan:** marka 15/700, ad 20–24 px, yıldız + "121 değerlendirme" (yorumlara kaydırır).
- **P4 Fiyat:** `[%10] ~~₺ 2,499.00~~ ₺ 2,249.00`.
- **P5 Beden seçici:** etiket "Beden"; çipler XS S M L XL 4XL 5XL 6XL (50×50 / uzun etiket 60×50); tükenen beden açık gri zeminli + çaprazlı; seçilmeden "SEPETE EKLE" → "Beden seçin" uyarısı (çipler titrer).
  Renk kardeşleri varsa "Renk" çipleri/örnek kareleri bedenin üstünde (REF-YOK, türetilir).
- **P6 Çapraz satış kutusu:** 1 px `--color-card-border` çerçeve (radius 4); başlık "Çorapta %30 İndirim!"; içte beyaz `--color-card` kart (radius 8): küçük görsel, ad, `[%30] ~~189.00~~ 132.30`, beden açılır listesi (40-46); anahtar ile dahil/değil.
  Altında bilgi: "İncelediğiniz ürün ile birlikte bu ürün eklenecektir!" (anahtar açıkken). Veri: `Product.upsellProductId`, `upsellDiscountPct`.
- **P7 Toplam:** indirimsiz toplam = ürün liste fiyatı (+ anahtar açıksa çapraz satış ürününün normal fiyatı). Gerçek toplam bunun altındaysa (ürün indirimi ve/veya çapraz satış) `Avantajlı Toplam [%N kırmızı] ~~indirimsiz~~ yeni`; değilse `Toplam ₺ 1,249.00`. (Ref 06: anahtar kapalı + ürün %10 → "Avantajlı Toplam"; ref 07: indirimsiz → "Toplam". Karar 2026-11-08.)
- **P8 Butonlar:** `SEPETE EKLE` (koyu accent) + `HEMEN AL` (accent) tam genişlik, üst üste. HEMEN AL → sepete ekler ve doğrudan `/odeme`.
- **P9 Bilgi satırı:** ikonlu iki madde: "1500₺ üzeri kargo bedava" (eşik `shipping.ts`'ten), "{Marka} Özel Tasarımı".
- **P10 Ürün Açıklaması (accordion, varsayılan açık):** ortalı başlık, açıklama (vurgu renkleri accent), "Ürün Özellikleri:" madde listesi (kumaş, kalıp, baskı…), kırmızı italik beden uyarısı. İçerik temizlenmiş HTML.
- **P11 Yorumlar:** başlık "Yorumlar" + sağda "Yorum Yap" (girişli + satın almış kullanıcı); özet "121 değerlendirmeye göre ★★★★★"; kart: yıldız, (başlık), tarih "10 Aralık 2025", ad "Enes A.", metin; sayfalama `1 2 3 > »`.
- **P12 "Seçenekler" (benzer ürünler):** büyük kalın başlık + 4'lü ürün satırı.
- SEO: Product JSON-LD (fiyat, stok, aggregateRating), `og:image`, kanonik. Stok: bedenler toplamı 0 → "Tükendi" durumu, butonlar pasif, "Stoğa girince haber ver" (MVP sonrası).
- Mobil (REF-YOK): galeri üstte kaydırmalı, bilgi altta, `SEPETE EKLE` ekran altına yapışık.

## C — Sepet sayfası  · ref: 08-cart-page
- **C1** "Sepetim ( n )" 24/700.
- **C2 Satır:** küçük görsel (≈ 54×80), ad, `Fiyat: ₺ …`, `Ürün Kodu: · Renk: Siyah · Beden: XS`, `Adet − 1 +`, sağ üstte çöp ikonu, sağda satır toplamı; altında 1 px ayırıcı. Satırdan PDP'ye bağlantı.
- **C3 Sipariş Özeti kutusu:** 1 px çerçeve, sağda sabit sütun ≈ 460 px; `Ara Toplam`, `Toplam`; "Kargo sonraki adımda hesaplanacaktır."; `ALIŞVERİŞİ TAMAMLA ›` → `/odeme`.
- **C4 Güven satırları:** kalkan ikonu "256 Bit SSL ile güvende alışveriş"; kamyon ikonu "1500 TL üzeri ücretsiz kargo".
- Boş sepet: ortalı gri sepet ikonu + "Sepetiniz boş" + `ALIŞVERİŞE BAŞLA`.
- Doğrulama: sayfa açılışında sunucuda fiyat/stok yeniden kontrol; değişen/tükenen ürün için satır içi uyarı.

## D — Sepet çekmecesi  · ref: 07-pdp-spartan (sağ panel), 09-cart-drawer-empty-mobile
- **D1** başlık + ✕ · **D2** satır (küçük görsel, ad, fiyat, renk/beden, adet −/+, çöp, "Düzenle" altı çizili bağlantı → beden/renk değiştirme)
- **D3** `ÖDEME ADIMINA GİT` çubuğu (açık gri, ikon) → `/odeme` · **D4** siyah alt çubuk: `Toplam ₺…` + `SEPETE GİT ›` → `/sepet`
- **D5** boş durum: gri ikon + `ALIŞVERİŞE BAŞLA` (kapatır / ana listeye gider).
- Davranış: ürün eklenince otomatik açılır; arka plan kararır; Esc/örtü tıklaması kapatır; odak tuzağı; body scroll kilidi.

## A — Giriş / Üye ol  · ref: 10-auth-login
- Düzen: sol form sütunu (≈ 265–330 px), sağda büyük beyaz daire içinde marka işareti (A4; logoyu kendi markanla değiştir).
- **A1** sekmeler `Üye Girişi` (aktif kalın) / `Üye Ol`. **A2** `* Email`, `* Şifre` (göz ikonu), `Üye Girişi` butonu, `Parolamı Unuttum`. **A3** "ya da" ayırıcı + `Google ile giriş yap`.
- Üye Ol sekmesi (REF-YOK): Ad, Soyad, Email, Şifre, Şifre tekrar, KVKK/Üyelik onay kutuları (zorunlu), `Üye Ol`.
- Hatalar alan altında kırmızı küçük metin; başarısız girişte genel mesaj ("E-posta veya şifre hatalı").
- Rate limit + e-posta doğrulama (Faz 9).

## K — Ödeme (checkout)  · ref: 11-checkout-step1-address (AÇIK TEMA)
Sayfa header/footer taşımaz (sade); sol işlem, sağ özet.
- **K1** `İndirim Kodu` girdi + koyu `Uygula`.
- **K2 Adım 1 — Adres:** `Teslimat Adresi` kartı ("Yeni Adres" seçili, 2 px koyu çerçeve): Ad · Soyad · Adres · Apartman/daire · Posta Kodu · İl ▾ · İlçe ▾ (il seçilince dolar) · Telefon (TR bayrağı +90) · ☑ "Bir sonraki işlem için bu adresi kaydet" · Adres Başlığı · `Kargo ile Devam Et`. İletişim e-postası girişsiz kullanıcı için en üstte.
  Kayıtlı adresi olan üye: adres kartları (radyo) + "Yeni adres".
- **K3 Adım 2 — Kargo:** kargo seçenekleri (ücret, süre); ≥ eşik ise "Ücretsiz". `Ödemeye Devam Et`.
- **K4 Adım 3 — Ödeme:** iyzico Checkout Form (gömülü/iframe ya da yönlendirme); fatura adresi = teslimat (onay kutusu); **Ön Bilgilendirme + Mesafeli Satış Sözleşmesi onayı** zorunlu.
- **K5 Sağ özet paneli** (`#f7f7f9`): satırlar (görsel + adet rozeti + ad + `Siyah / XS` + fiyat), Ara Toplam, Kargo, İndirim, **Toplam**; altta "powered by …" yerine gizlilik/iade bağlantıları.
- Adım göstergesi: `1 Adres → 2 Kargo → 3 Ödeme` (tamamlananlar özet satırı olarak kalır, "Düzenle").
- Sonuç sayfaları: `/siparis/[no]/tesekkurler` (özet, e-posta bilgisi), `/odeme/hata` (tekrar dene).

## S — Arama  · REF-YOK (türetilir) · wf-12
Header'daki 🔍 → header'ın altından tam genişlik koyu panel açılır: büyük underline girdi ("Ara…"), altında canlı sonuçlar (en çok 8 ürün kartı, kompakt) + "Tüm sonuçlar ›". Esc ile kapanır. `/ara?q=` tam sonuç sayfası (L tipi, `wide`). Debounce 250 ms. Türkçe karakter katlama (ı/i, ş/s, ğ/g…) — PostgreSQL `unaccent` + `ILIKE`, MVP'de FTS gerekmez.

## M — Mobil (413 px)  · wf-11 (REF-YOK, tek referans: boş çekmece)
Header: ☰ · logo (ortalı) · 🔍 🛒; menü soldan tam yükseklik çekmece, akordeon alt menüler. Liste 2 sütun + "Filtrele" alt sayfa.
PDP: galeri kaydırmalı + nokta; bilgi altta; `SEPETE EKLE` sabit alt çubuk. Sepet çekmecesi %100 genişlik (ref 09'daki gibi beyaz).

## Statik / diğer sayfalar (içerik kullanıcıdan)
`/sss`, `/iletisim` (form + bilgiler), `/blog` + `/blog/[slug]`, `/kargo-ve-iade`, `/gizlilik`, `/kullanici-sozlesmesi`,
`/mesafeli-satis-sozlesmesi`, `/on-bilgilendirme-formu`, `/kvkk-aydinlatma`, `/cerez-politikasi`. Sade tipografik şablon (koyu zemin, ≈ 800 px okuma genişliği).
**Faz 12:** yasal/SSS sayfaları `LegalDraft` ile "TASLAK + [METİN GELECEK]" yer tutucu (uydurma hukuki metin yok, `noindex`); blog statik (`src/content/blog.ts`);
iletişim formu `ContactMessage` tablosuna yazar (zod + KVKK onayı + bal küpü + oran sınırı), yönetimde `/yonetim/mesajlar`. Çerez onay bandı (REF-YOK, türetildi): alt şerit, "Tümünü Kabul Et" ve "Reddet" eşit görünürlükte,
analitik/pazarlama varsayılan KAPALI, karar çerezi `consent` (180 gün); footer'daki "Çerez Ayarları" yeniden açar. Bant yalnız `(shop)` düzeninde.
Hesap: `/hesabim` (siparişler, adresler, profil, çıkış) — koyu tema, listelerde sade tablo/kart (REF-YOK).
