# REFERENCE-NOTES — Referans ekran görüntüsü incelemesi (Faz 0)

Kaynak: `reference/slices/*` (tüm dilimler tek tek incelendi), `reference/wireframes/*` yalnızca teyit için; çelişkide ekran görüntüsü kazanır.
Bu dosya **gözlem notudur**; marka adı, metin, ürün ve görseller bize ait olacağından burada içerik kopyalanmaz — yalnızca yapı, davranış ve ölçü kaydedilir.
Etiketler: **[ÇELİŞKİ]** DESIGN-SYSTEM/PAGES-SPEC ile uyuşmaz · **[EKSİK]** spec'te yok ama referansta var · **[ARTEFAKT]** yakalama kusuru, uygulanmaz.

---
## KARARLAR (2026-11-07) — bağlayıcı; aşağıdaki "öneri" ifadelerinin yerine geçer
Kural: doküman ile referans ekran görüntüsü çelişirse **ekran görüntüsü kazanır**. Yakalama kusuru ve açık hata olanlar (aşağıda "bilinçli sapma") hariç.

### A. Kullanıcı kararları
| # | Konu | Karar |
|---|---|---|
| A1 | Node sürümü | **Node 24 (v24.11.1) ile devam.** Prisma 7 (`>=24` kabul) ve Next 16 (`>=20.9`) ile uyumlu. `docs/STACK-LOCK.md` Node satırı buna göre güncellendi. |
| A2 | Git | `git init -b main` yapıldı; `.gitignore` oluşturuldu (`reference/`, `.qa/`, `.env*` — `.env.example` hariç — dahil). Henüz commit yok. |
| A3 | MCP | Playwright (`@latest`) ve context7 (sürümsüz) **olduğu gibi bırakıldı**. Not: `STACK-LOCK.md` farklı sürüm kilitliyor; bilinçli sapma. |
| A4 | Canlı ölçüm | Referans site adresi verilmedi (yer tutucu geldi) → **canlı ölçüm YAPILMAYACAK.** `design-extractor` çalıştırılmaz; "tahmin" değerler ekran görüntülerinden piksel örneklemesiyle yaklaşık kalır, Faz 1'de token'lar bu değerlerle açılır. Adres sonradan gelirse ölçüm ayrı fazda yapılır. |
| A5 | Çelişki kuralı | Ekran görüntüsü kazanır; üç ana konu aşağıda (B). |

### B. Ekran görüntülerine bakılarak verilen kararlar
| # | Konu | Karar | Dayanak |
|---|---|---|---|
| B1 | **Yıldız rengi** | Liste, ana sayfa kartı, ana sayfa yorumları ve PDP üst puan satırı: `--color-star` **#f7c603 (sarı)**. PDP "Yorumlar" bölümü (özet + kartlar): **yeni token `--color-star-review: #ffffff`** (beyaz, 18 px dolu yıldız). | 02/03/01 sarı; 06 s3–s4 beyaz |
| B2 | **Görsel oranı** | Kart görsel kutusu **kategoriye göre**: `Category.imageAspect = "square" \| "portrait"`. `square` (Giyim): kutu ≈ 1:1 (201×204), poster `object-fit: contain` ortalı. `portrait` (Kozmetik, Sakal Yağı, Takı, ana sayfa, PDP "Seçenekler"): **2:3**, `object-cover` tam kaplama. | 02: 201×204 kutu; 03/04/05/01: 2:3 |
| B3 | **Checkout köşe yuvarlaklığı** | Yalnızca ödeme sayfasında **`--radius-co: 8px`**: girdiler, "Yeni adres" kartı, birincil buton (`Kargo ile Devam Et`, `Uygula`), özet rozetleri uygun. Ana tema 0 px kuralı **değişmez**. Adet rozeti ve adım rozeti daire. | 11 |

### C. Diğer çelişkilerde verilen kararlar (ekran görüntüsü kazandı)
1. **Ana sayfa yorum kartı metni:** 2 satır + ellipsis (DESIGN-SYSTEM doğru, PAGES-SPEC H5 "3 satır" yanlış → PAGES-SPEC düzeltilecek).
2. **Boş facet'li kategoriler (Kozmetik, Sakal Yağı):** referans geometri korunur — filtre sütunu yerinde kalır, ızgara x=272'den başlar, yalnızca "Filtreleri temizle" (muted) görünür. Gizleme önerisi **geri çekildi**.
3. **Kart ad satırı:** `sidebar` düzenlerde en çok 2 satır; `wide` (Takı) düzeninde **tek satır + ellipsis**.
4. **Kart alt satırı** ("N Beden" / "2 Renk 10 Beden" / "4 Gemstone"): 14 px/400 **beyaz**, ürüne göre serbest metin; DATA-MODEL'de varyant ekseni adı serbest `label`. Rozet yoksa fiyat satırında sol boşluk yok.
5. **PDP beden çipi durumları:** mevcut = 1 px beyaz çerçeve; **seçili = çerçevesiz, kalın beyaz metin** (Kheshig XS); tükenmiş = `--color-chip-soldout` + çapraz çizgi. **Mevcut tek bir beden varsa otomatik seçili gelir.** Birden çok mevcut bedende hiçbiri seçili gelmez (Spartan).
6. **PDP toplam kuralı (P7 düzeltildi):** "İncelediğiniz ürün ile birlikte bu ürünler de sepetinize eklenecektir!" bilgi metni anahtar durumundan bağımsız **her zaman görünür**. Etiket: üründe indirim varsa **"Avantajlı Toplam"** + kırmızı `%N` + `~~eski~~ yeni`; indirim yoksa **"Toplam"** + tek fiyat. Çapraz satış anahtarı açılınca tutar canlı artar. Anahtar varsayılan **kapalı**.
7. **Sepet çekmecesi satırı:** "Ürün Kodu" **gösterilmez** (yalnız sepet sayfasında). Çekmece boş durumda **yalnızca ikon + `ALIŞVERİŞE BAŞLA`**, "Sepetiniz boş" metni yok.
8. **PDP "Seçenekler" başlığı:** sola hizalı, ≈ 32 px/800 (ana sayfa bölüm başlıkları ortalı kalır).
9. **Ana sayfa güven satırı (3 madde):** referansta var → `TrustRow` bileşeni eklenir; sıra: koleksiyon karoları → güven satırı → footer. İçerik `siteConfig`'ten.
10. **Footer / sayfa yüksekliği:** `min-h-screen` ile footer dibe itilmez; içerik bitince footer gelir (04 Sakal Yağı).
11. **Para biçimi:** `formatTRY()` → `₺ 1,249.00` tek biçim (çekmece alt çubuğundaki `₺1,249.00` görünümü glif aralığı kabul edildi). CLAUDE.md kuralı geçerli.
12. **Sepet konteyneri:** `max-width: 1483px` korunur (ölçülen 1467 px, 15 px kaydırma çubuğu payı).
13. **Çekmece/header katman sırası:** çekmece header'ın üstüne biner (07).
14. **PDP galeri:** `lg:sticky top-20` (ekranda ima ediliyor, doğrulanamadı → REF-YOK türetme).

### D. Bilinçli sapmalar (referanstaki kusur/erişilebilirlik; PR özetinde işaretlenir)
- "N değerlendirme" metni **kırılmaz** (`whitespace-nowrap`); referansta uzun sayıda yıldızlar alt satıra düşüyor.
- Sepet sayfasında "Düzenle" bağlantısı **okunur** (referansta neredeyse görünmez).
- Girişte "ya da" etiketi: zemin `--color-bg`, metin `--color-fg-muted` (referans ≈ 1.4:1 kontrast); Google butonu **tek satır** (daha geniş pill).
- PDP yorum başlığı `--color-fg` (referansta siyah-üstü-siyah, okunmaz).
- Rozet yalnızca gerçek indirim varsa render edilir (referansta boş beyaz kare görülen kareler).
- Güven satırı ile butonlar arasında 16 px boşluk (referansta ≈ 4 px).
- Ödeme sayfasında "powered by …" gösterilmez.
- Yakalama kusurları **uygulanmaz**: üstteki boş 80 px, ortada görünen sticky header, tarayıcı çerçevesi/yer imleri, yüklenmemiş boş görseller.

### E. Yeni/ güncellenen token'lar (Faz 1'de `DESIGN-SYSTEM.md`'ye işlenecek)
`--color-star-review: #ffffff` · `--radius-co: 8px` · `Category.imageAspect` (veri alanı) · mobil header yüksekliği önerisi 64 px (REF-YOK).

### F. Açık kalanlar
- Yazı tipi ailesi, nav/başlık px, muted renk, animasyon süreleri, 1440 px eşiği: **canlı ölçüm yok** → ekran görüntülerinden yaklaşık değerle başlanır, `visual-diff` ile ayarlanır.
- Takı sayfasında 1138 px'te 4. kartın sağa taşması: Faz 6'da doğrula (4×265 + 3×24 = 1132 px sığmalı).

---
## 01 — Ana sayfa (s1–s6, 1138 px)
**Bölüm sırası:** (1) header · (2) beyaz duyuru marquee · (3) hero slider · (4) beyaz promosyon marquee · (5) 4'lü ürün satırı (kartlar) · (6) yorum bölümü (başlık + puan hapı + 3'lü carousel + ok/nokta) · (7) hikâye bloğu (başlık + ortalı paragraf) · (8) koleksiyon karoları (3 sütun × 5 satır = 15 karo) · (9) güven satırı (3 madde: SSL, ücretsiz kargo eşiği, kişiye özel ürün; ikon üstte, metin altta, ortalı) · (10) footer.
**Etkileşim ipuçları:** hero'da ‹ › kare butonlar + 20 nokta (aktif = uzun koyu hap); iki marquee soldan sağa/sola sürekli akar; ürün kartında görselin altında beyaz tam genişlik "SEPETE EKLE"; yorum carousel'de yuvarlak siyah oklar + 4 nokta; karo altında yapışık koyu "SATIN AL".
- [ARTEFAKT] Sayfanın en üstündeki 80 px boş siyah alan ve footer üstündeki ortada görünen header: sticky header yakalama kusuru. Header'ı yalnızca üstte konumlandır.
- [EKSİK] **Güven satırı (9)** DESIGN-SYSTEM/PAGES-SPEC'te ana sayfa bölümü olarak yok (yalnızca sepet C4 ve PDP P9'da). Öneri: H7 ile footer arasına `TrustRow` bileşeni ekle (içerik `siteConfig`).
- [EKSİK] Ürün kartında yalnızca beyaz hız düğmesi var, boyut seçici açılımı gösterilmemiş (PAGES-SPEC H4 ile aynı belirsizlik).
- Marquee metin ayırıcısı: aynı cümle boşlukla tekrarlanır, ikon/nokta yok.
- Yorum kartında yorum görseli ürün fotoğrafı; kart metni 2 satırda ellipsis ("…") — PAGES-SPEC "3 satır" diyor, DESIGN-SYSTEM "2 satır". **[ÇELİŞKİ]** → ekran görüntüsü 2 satır; 2 satır uygula.
- Karo oranı gözle 3:4; wordmark görseli karonun dikey ortasının biraz altında, "SATIN AL" çubuğu görselin alt-ortasında.

## 02 — Giyim listesi (s1–s3, sidebar tipi)
**Sıra:** header · `h1` "Giyim" (sola) · [sol: filtre sütunu | sağ: 4 sütun ızgara] · "Yükleniyor" göstergesi · footer.
**Filtre sütunu:** üç açılır grup (Beden · Renk · Şort Beden) başlıkta ⌃; çipler 1 px beyaz çerçeve, etiket kalın + soluk `( 46 )` adet; sonda "Filtreleri temizle" (muted).
**Kart:** görsel (poster ortalı, kutu içinde) · marka (kalın) · ad (2 satıra kırılır) · `[%8 rozet] ~~eski~~ yeni` · alt satır: "10 Beden" / "2 Renk 10 Beden".
- [EKSİK] **Kart alt satırı ("N Renk N Beden")** DESIGN-SYSTEM'in kart anatomisinde yok (PAGES-SPEC L3'te var) → token/tipografi: 14 px/400 beyaz (muted değil).
- Ad satırı sayısı kartlar arasında değişir; fiyat satırı ad bittikten sonra başlar → **satır hizası sabitlenmez**, kartlar yukarıdan hizalı, yükseklik içerikle büyür.
- Rozet bazı kartlarda yok (indirimsiz ürün): fiyat tek satır, solda boşluk yok.
- Son satırda lazy görseller bulanık (LQIP) — blur placeholder gerekli.
- Sonsuz kaydırma: sonda "Yükleniyor" + dönen ikon, ızgaranın ortasında (muted).

## 03 — Kozmetik & Sağlık (s1–s3, sidebar yerleşimli ama filtre YOK)
- Filtre sütunu boş; yalnızca "Filtreleri temizle" görünüyor. **[ÇELİŞKİ/EKSİK]** PAGES-SPEC bunu `wide` tipi için söylüyor; burada başlık sola hizalı + sütun boş → bu kategori `sidebar` düzeni ama facet'i yok. Öneri: facet yoksa sütunu ve "Filtreleri temizle"yi **gizle**, ızgarayı tam genişlik kullan (REF'ten sapma, PR'da işaretle).
- İlk satırda iki görsel yüklenmemiş (boş alan) — **[ARTEFAKT]**.
- Yıldız + "N değerlendirme": uzun sayıda ("167 değerlendirme") ikinci yıldız alt satıra düşüyor ve metin iki satır oluyor → bu kırılma kusurdur; `flex-nowrap` + `whitespace-nowrap` ile **kırılmayacak şekilde** uygula (iyileştirme, P2).
- **Tükendi:** görsel `#848585` gri yıkama, sağ üst siyah "Tükendi" etiketi (≈ 60×28), fiyat/yıldız görünür kalır.
- Görsel yüksekliği burada 2:3'ten uzun (≈ 205×306): kutular görselin doğal oranını izliyor, sidebar tipindeki 1:1 kutu yalnızca giyim posterlerine özgü. **[ÇELİŞKİ]** DESIGN-SYSTEM "görsel kutusu ≈ 1:1" diyor → oran **kategoriye/ürüne göre** (Giyim 1:1, Kozmetik 2:3). Öneri: `Category.imageAspect` ya da kart görsel kutusunu `contain` + sabit `aspect-[2/3]`.

## 04 — Sakal Yağı (s1–s2, alt kategori)
- Kozmetik ile aynı düzen; filtre boş. Tükendi örneği: yıkama **görsel + etiket** üzerinde, görsel hâlâ okunabilir (gri örtü ≈ %50).
- Başlık sola hizalı ≈ 28–32 px/400 ("Giyim" ile aynı).
- Sayfa içeriği kısa → footer sayfa altına itilmez; ızgara altında ≈ 280 px boş siyah alan kalıyor (min-height yok). Footer, içerik bittikten hemen sonra gelir; `min-h-screen` kullanma ya da sticky footer'ı bilerek karar ver.

## 05 — Takı (s1–s2, wide tipi)
- Başlık ortalı, BÜYÜK, 800 ağırlık; kenar 12 px, kart 265 px, boşluk 24 px; görsel 2:3 tam kaplama.
- Ad tek satırda ellipsis ("…Altın Balta Koly…"); **[EKSİK]** DESIGN-SYSTEM "en çok 2 satır" diyor, wide tipinde tek satır ellipsis → wide kartta `line-clamp-1`.
- Alt satır varyant özeti: "3 Yüzük Renk 9 Yüzük Beden" / "4 Gemstone" / "2 Metal" → **varyant boyut adları ürüne göre değişir** (Renk/Beden/Gemstone/Metal). Veri modeli: `VariantAxis.label` serbest metin (DATA-MODEL'e bak).
- İndirimsiz üründe fiyat satırı hizası: rozet yok, fiyat alt satırda (boş üst satır bırakılmıyor).
- Wide tipinde 4. kart sağ kenardan taşıyor (1138 px'te ızgara 4×265+3×24 = 1132 → sığar; taşma yakalama kusuru olabilir) → 1138'de dört sütun doğrula.

## 06 — PDP (Kheshig, 1138×4606, s1–s5)
**Sıra:** header · [sol: dikey küçük resim şeridi (⌃ ⌄) + ana görsel (‹ ›) | sağ bilgi paneli] · bilgi paneli: marka · ad · yıldız+sayı · fiyat (`[%10 siyah rozet]` + eski/yeni) · "Beden" + çipler · çapraz satış kutusu · "Avantajlı Toplam" · `SEPETE EKLE` (koyu) · `HEMEN AL` (accent) · güven satırı (2 madde) · "Ürün Açıklaması" accordion (—) · [tam genişlik] "Yorumlar" + "Yorum Yap" + özet + kartlar (5) + sayfalama · "Seçenekler" + 4'lü satır · footer.
**Etkileşim ipuçları:** küçük resim şeridi oklu; ana görselde kare ‹ ›; çapraz satış anahtarı (toggle) kapalı başlar; beden çipleri: yalnızca 1 beden (XS) mevcut, kalan 9 çaprazlı soluk.
- [ARTEFAKT] Ana görsel alanı boş (lazy görsel yüklenmemiş); küçük resimler görünüyor. Ana görsel `next/image priority` olmalı.
- **[ÇELİŞKİ]** Mevcut XS çipi: çerçevesiz, kalın beyaz metin — spec "1 px beyaz çerçeve" diyor; burada seçili/otomatik seçili durum olabilir. Öneri: tek mevcut beden **otomatik seçili** + seçili stil = çerçevesiz kalın metin ya da dolu zemin → Spartan ekranında (07) tüm çipler 1 px çerçeveli (hiçbiri seçili değil). Karar: **seçili = beyaz zemin + siyah metin** (REF-YOK, türet) ya da referansı birebir izlemek için seçili = 2 px çerçeve; tek net soru olarak PR'a bırak.
- Accordion açıklaması içinde **vurgu rengi** (turkuaz) bağlantı benzeri satırlar ve **kırmızı italik** uyarı → `sanitize-html` izin listesine `span style color` yerine **sınıf** (`.accent`, `.warn`) ile izin ver; inline renk yok.
- Yorum kartları: tam genişlik (≈ 1120 px), **dikdörtgen 1 px beyaz çerçeve, radius 0**; yıldızlar beyaz-dolu 18 px (ana sayfadaki sarı yıldızdan farklı!). **[ÇELİŞKİ]** DESIGN-SYSTEM `--color-star` sarı diyor; PDP yorum bölümünde yıldızlar **beyaz**. Üst özet satırında da beyaz yıldız, "121 değerlendirmeye göre" soluk. Öneri: `--color-star-review: #ffffff`.
- Yorum başlığı kalın siyah-on-siyah (okunmuyor: "o7", "Cago işini biliyor") → başlık rengi `#000` olarak kalmış hata **[ARTEFAKT/HATA]**; bizde başlık `--color-fg`, 15 px/700.
- Sayfalama: ‹ (beyaz dolu pasif) · 1 (aktif, çerçevesiz soluk) · 2 · 3 · › · »; kare 32×32, 1 px çerçeve.
- "Seçenekler" başlığı büyük (≈ 32 px/800), **sola hizalı** (ana sayfa başlıkları ortalı). Kart satırı wide düzen (12 px kenar, 265 px kart). Rozet kutusunda **metin yok** (boş beyaz kare) → veri yüklenmemiş kusur; render hatasını önle (rozet yalnızca indirim varsa).
- Çapraz satış: başlık 24/500; kart beyaz; anahtar sağ üstte kapalı; kırmızı %30 rozet; eski/yeni fiyat; "Çorap Beden" etiketi soluk, `select` 40-46; altta ⓘ bilgi metni; "Avantajlı Toplam" + kırmızı %10 + eski/yeni fiyat sağda.
- [EKSİK] Çapraz satış anahtarı **kapalıyken** bilgi metni ve "Avantajlı Toplam" görünüyor (Kheshig) ama Spartan'da etiket "Toplam" (anahtar kapalı, çekmece açık) → **kapalı = "Toplam"** (07), Kheshig ekranı **açık/hesaplı** görünüm gibi okunuyor (anahtar kapalı çizilmiş olsa da). Çelişki tek yerde: anahtarın kapalı olduğu halde "Avantajlı Toplam" gösteren kare büyük olasılıkla ürün-düzeyi indirim (%10) gösteriyor, çapraz satış toplamı değil. Öneri: P7 kuralı olduğu gibi kalsın (yoksa "Toplam", varsa "Avantajlı Toplam"), PR'da işaretle.
- Güven satırı butonların **hemen altında, boşluksuz** (≈ 4 px) — beyaz boşluk eksik, bizde 16 px ver (iyileştirme).
- Bilgi paneli sticky değil: panel uzun açıklama ile galerinin altına kadar uzuyor; sol galeri sticky görünmüyor (ana görsel yalnızca üst bölgede). Karar: galeri `lg:sticky top-20`.

## 07 — PDP Spartan + açık çekmece (1911 px)
- Header **≥1440 düzeni**: nav iki yana bölünmüş, logo ortada; çekmece **header'ın üstüne** biner (z-index > header) ve tam yükseklik, ≈ 410 px.
- Çekmece: üstte "Sepetim ( 1 )" + ✕; satır: küçük görsel, ad, `Fiyat:`/`Renk:`/`Beden:` (etiketler soluk), `Adet − 1 +`, sağda satır toplamı, sağ üstte çöp, altında "Düzenle" (altı çizili); sabit alt: `ÖDEME ADIMINA GİT` (açık gri çubuk + ikon) → siyah çubuk (`Toplam` + `SEPETE GİT ›`).
- **[ÇELİŞKİ]** Çekmece satırında **Ürün Kodu yok** (sepet sayfasında var) → çekmecede gizle.
- Arka plan örtüsü ≈ %20 siyah, çekmece dışında PDP görünür kalır; çapraz satış kartı gri (örtü) görünür.
- Accent: kırmızı tema; "SEPETE EKLE" koyu kırmızı, "HEMEN AL" kırmızı; çapraz satış rozeti accent renkli (`#842215`-benzeri koyu kırmızı) — DESIGN-SYSTEM ile tutarlı.
- Küçük resim şeridi: aktif olmayanlar soluk, ana görsel çok büyük (≈ 825 px genişlik); oklar kare 40×40.

## 08 — Sepet sayfası (1919×994; üstteki ≈ 80 px tarayıcı çerçevesi)
**Sıra:** header (≥1440 düzeni) · "Sepetim ( 1 )" · [sol: ürün satırı + 1 px ayırıcı | sağ: Sipariş Özeti kutusu] · footer.
- Konteyner x=218–1685 (≈ 1467 px) → DESIGN-SYSTEM'deki 1483'ten ≈ 16 px dar; **±16 px tolerans** (sağda kaydırma çubuğu 15 px yer kaplıyor).
- Satır: görsel 54×80, ad 15 px, `Fiyat:` soluk, `Ürün Kodu: (boş) · Renk: Siyah · Beden: XS`, `Adet − 1 +`, sağda satır toplamı, çöp sağ üstte, "Düzenle" çok soluk (görünmez gibi) → **[EKSİK/HATA]** "Düzenle" bu sayfada okunmuyor; bizde okunur yap.
- Özet kutusu: 1 px `--color-line-strong`, ≈ 460 px; `Ara Toplam`, `Toplam` (büyük), "Kargo sonraki adımda hesaplanacaktır.", `ALIŞVERİŞİ TAMAMLA ›` (metin CTA, ortalı), iki güven satırı ikonlu (kalkan, kamyon) küçük 12 px.
- [ARTEFAKT] Tarayıcı çerçevesi, yer imleri ve adres çubuğu ölçülerde çıkarılır; **kişisel yer imleri içeriği hiçbir yere kopyalanmaz**.
- Sepet ikonunda rozet: sağ üstte "1" (küçük, üst indis).

## 09 — Mobil boş çekmece (413×921)
- Beyaz tam genişlik; üstte "Sepetim ( 0 )" 18 px/700 + ✕ (sağ üst); altında 1 px ayırıcı; **büyük gri sepet ikonu** (≈ 150×130, `#cecece`) ortalı; ayırıcı; `ALIŞVERİŞE BAŞLA` koyu tam genişlik 48 px; altı boş beyaz.
- [EKSİK] "Sepetiniz boş" metni **yok** (PAGES-SPEC C boş durumda ekliyor) → çekmecede yalnızca ikon + buton; sepet sayfası boş durumu REF-YOK.
- Üst kenarda ≈ 3 px koyu çizgi = tarayıcı çerçevesi artefaktı.

## 10 — Üye girişi (s1–s2)
**Sıra:** header · [sol form sütunu ≈ 263 px: sekmeler (Üye Girişi kalın / Üye Ol ince) · `* Email` · `* Şifre` (göz) · `Üye Girişi` metin buton (ortalı, koyu) · "ya da" ayırıcı · Google pill · "Parolamı Unuttum"] · sağda dev beyaz daire + marka çizimi · footer.
- Sol form x=55, girdi altı çizgi 1 px (`--color-field-line`), kırmızı `*`.
- **[ÇELİŞKİ]** "Üye Girişi" butonu **zemini yok**, kalın metin ortalı (spec "buton" diyordu) → **metin buton**; erişilebilirlik için odak halkası zorunlu.
- "ya da" ayırıcı: çizgi **beyaz**, etiket zemini beyaz üstüne soluk gri → düşük kontrast (≈ 1.4:1) → bizde etiket zemini `--color-bg`, metin `--color-fg-muted`.
- Google butonu iki satıra kırılmış ("Google ile / giriş yap") — dar ≈ 126 px pill → **genişliği artır**, tek satır.
- Daire: ≈ 620 px çap, sağa kaydırılmış; logo bizde kendi marka işaretimiz.
- Sayfa yüksekliği 1666 px: formun altında büyük boşluk, footer sayfanın dibinde.

## 11 — Ödeme adım 1 — Adres (1153×919, AÇIK TEMA)
- Header/footer yok. İki sütun: sol (≈ 495 px) işlem, sağ (≈ 577 px'ten) özet paneli `#f7f7f9`.
- Sol sıra: "İndirim Kodu" + girdi + koyu `Uygula` · adım rozeti (daire "1") + "Adres" · "Teslimat Adresi" · kart (2 px koyu çerçeve): ✔ "Yeni Adres", Ad/Soyad, Adres, Apartman/Posta Kodu, İl ▾/İlçe ▾, Telefon (TR bayrağı, +90, üstte küçük etiket), ☑ "Bir sonraki işlem için bu adresi kaydet", Adres Başlığı · `Kargo ile Devam Et` (koyu, tam genişlik, radius ≈ 8) · alt ayırıcı (sonraki adımlar kapalı, görünmüyor).
- Sağ: ürün satırı (görsel + adet rozeti dairesi "1" sağ üstte, ad kalın 13 px, varyant soluk), fiyat sağda; ayırıcı; `Ara Toplam` (ⓘ ikonu) ; ayırıcı ; `Toplam` kalın büyük; en altta "powered by …" (**bizde gösterilmez**).
- **[ÇELİŞKİ]** Girdi radius ≈ 8 px, buton radius ≈ 8 px; bu sayfa **açık tema ve yuvarlak köşe** — DESIGN-SYSTEM'in "0 px" kuralı ana temaya özgü. Checkout tokenları ayrı (`--color-co-*`) + `--radius-co: 8px` ekle.
- Girdi placeholder'ı küçük (13 px, `--color-co-muted`); "Telefon" doluyken etiket küçülür (floating label).
- İletişim e-postası alanı bu karede **görünmüyor** (giriş yapmış kullanıcı olabilir) → PAGES-SPEC K2'deki "girişsiz için en üstte" kuralı korunur.

## 12 — Mega menü kolajı (849×496)
- 5 panel yan yana kolajı: Koleksiyonlar (15 öğe, 6'sında `›`), Takı (3 öğe, hepsi `›`), Giyim (9 öğe, hepsi `›`), Kozmetik & Sağlık (4 öğe, hepsi `›`), Aksesuar & Misc. (2 öğe, hepsi `›`).
- Panel: siyah zemin, 1 px koyu kenar, öğe 15 px/500, dikey ≈ 27 px aralık; `›` sağda; uzun etiketler iki satıra kırılır ("The Dead / Series"). Panel genişliği içeriğe göre (Koleksiyonlar ≈ 160 px, Giyim ≈ 160 px).
- **[ÇELİŞKİ]** Panel öğe sayısı Koleksiyonlar'da 15: PAGES-SPEC G3 ile aynı. Kolaj, nav'ın ikiye bölündüğü **≥1440 düzeni**; panel üst kenarı nav satırının hemen altı, başlıkla bitişik (boşluk yok) → fare nav'dan panele geçerken kapanmaz.
- Alt panel (`›`) davranışı bu kolajda **gösterilmiyor** → yana açılan ikinci panel REF-YOK, türet: sağda 1 px boşluksuz, aynı stil.
- Nav başlığında ▾ chevron; açık başlıkta chevron döndürülmez (kolajda aynı kalmış).

---
## Çapraz gözlemler (tüm sayfalar)
1. **Header ≥1440 vs 1024–1439:** 1138 px kareler logo SOLDA, nav tek sıra, "Kozmetik & Sağlık" ve "Aksesuar & Misc." **iki satıra kırılmış** ve ▾ chevron küçük/üst indis; 1911/1919 px karelerde logo ortada. Spec ile uyumlu.
2. **Footer** her sayfada aynı: 4 sütun + büyük logo, Instagram ikonu solda, ödeme logoları sağda, telif satırı en altta. Koleksiyon listesi footer'da **15 öğe tek sütun** (uzun).
3. **Rozet:** liste/ana sayfada beyaz kare siyah metin; PDP fiyatında **siyah** kare beyaz metin; çapraz satışta kırmızı → DESIGN-SYSTEM ile uyumlu.
4. **Yıldız rengi:** liste/ana sayfa/PDP üst satırı **sarı**, PDP yorum bölümü **beyaz** (bkz. 06).
5. **Para biçimi:** `₺ 1,249.00` (₺ ile rakam arasında boşluk, liste/PDP) fakat çekmece alt çubukta `₺1,249.00` (boşluksuz) — spec "₺ 1,249.00 / ₺1,249.00" diyor; karar: **tek biçim `₺ 1,249.00`**, `formatTRY()` tek yerde.
6. **Tipografi:** Poppins gibi görünüyor (geometrik, "ş ğ ı İ" doğru); fiyatlar belirgin daha kalın/geniş (800) → fiyat ağırlığı 800 doğrulansın.
7. **Hareket ipuçları:** marquee, hero otomatik oynatma, çekmece sağdan kayar, sonsuz kaydırma "Yükleniyor" döner ikon, LQIP bulanık görseller, tükenmiş görsel gri yıkama.

---
## REF-YOK ekranlar ve önerilen türetme kararı
| # | Ekran / durum | Önerilen karar (1–2 cümle) |
|---|---|---|
| 1 | Arama paneli (`/ara`) | Header altından tam genişlik `#000` panel; büyük underline girdi (`--color-field-line`), altta kompakt 4'lü kart satırı + "Tüm sonuçlar ›"; Esc/örtü ile kapanır, odak girdiye. |
| 2 | Mobil menü (<1024) | Soldan tam yükseklik `#000` çekmece, akordeon alt menüler, kapat ✕; header'da ☰ + ortalı logo + 🔍 🛒 (referansla aynı yükseklik 80→64 px önerilir, DESIGN-SYSTEM'e eklenmeli). |
| 3 | Mobil liste | 2 sütun, 12 px kenar, "Filtrele" butonu (outline, sol üstte) → alt sayfa (bottom sheet) içinde facet'ler; kart içeriği masaüstüyle aynı. |
| 4 | Mobil PDP | Galeri üstte yatay kaydırmalı + nokta; bilgi altta; `SEPETE EKLE` ekran altına yapışık (accent koyu), `HEMEN AL` üstte yer almaz → panel içinde kalır. |
| 5 | "Üye Ol" formu | Girişle aynı underline girdiler: Ad, Soyad, Email, Şifre, Şifre tekrar, KVKK/Üyelik onay kutuları (1 px beyaz kare), `Üye Ol` metin buton. |
| 6 | Hesap sayfaları (`/hesabim`) | Koyu tema, sol dikey sekmeler (Siparişler · Adresler · Profil · Çıkış), sağda sade 1 px çerçeveli kart/tablo; liste satırı `Sipariş No · Tarih · Durum · Tutar`. |
| 7 | Kargo (adım 2) / Ödeme (adım 3) | Açık checkout temasında radyo kartlar (2 px koyu çerçeve seçili); adım 1 tamamlanınca özet satırı + "Düzenle"; iyzico hosted form kutusu aynı kart stilinde. |
| 8 | Sipariş teşekkür / ödeme hata | Açık checkout teması; büyük ✔ daire, sipariş no, özet kartı, e-posta bilgisi; hata sayfasında `Tekrar Dene` koyu buton. |
| 9 | Statik sayfalar (S.S.S., İletişim, Blog, hukuki) | Koyu zemin, ≈ 800 px okuma sütunu, `h1` 32/500, gövde 15/400 satır yüksekliği 1.7; S.S.S. accordion (PDP açıklama stili). |
| 10 | Hover / odak durumları | Hover: nav ve link altı çizgi, buton %8 aydınlat; odak: 2 px beyaz halka, offset 2 (DESIGN-SYSTEM §6); açık temalarda `#272727` halka. |
| 11 | Lightbox (PDP ana görsel) | Tam ekran `#000/%90` örtü, ortalı görsel, ‹ › ve ✕ kare butonlar; Esc/klavye ok; odak tuzağı. |
| 12 | Renk kardeşleri çipleri (PDP) | Beden üstünde "Renk" etiketi + 40×40 örnek kareleri (1 px beyaz çerçeve, seçili = 2 px); tıklayınca kardeş ürünün PDP'sine gider. |
| 13 | Sıralama menüsü (liste) | Başlığın sağında sade metin açılır menü "Sırala: Öne çıkan ▾"; seçenekler Fiyat ↑/↓, Yeni; 14 px/500. |
| 14 | Boş liste / boş arama sonucu | Ortalı "Bu filtrelerle ürün bulunamadı." + `Filtreleri temizle` metin buton. |
| 15 | Yorum Yap formu | Açılır modal: yıldız seçici (beyaz), başlık, metin, `Gönder`; yalnızca girişli + satın almış kullanıcı. |
| 16 | Çekmece "Düzenle" akışı | Satırın altında beden/renk seçicisi açılır (satır içi), `Güncelle` küçük koyu buton. |

---
## design-extractor ölçüm planı (İPTAL / ERTELENDİ — referans adres verilmedi, bkz. KARARLAR A4)
Aşağıdaki plan yalnızca adres gelirse kullanılır.
**Gerekli girdi:** referans site adresi (kullanıcı verecek). **Kapsam:** DESIGN-SYSTEM'de "tahmin"/"doğrulanacak" olanlar — font ailesi, nav ve başlık px, `--color-fg-muted`, yorum kartı çerçeve/radius, mega menü kenarı, hover/odak, 1440 px eşiği, animasyon süreleri, ayrıca bu notlardaki [ÇELİŞKİ] maddeleri (beyaz PDP yıldızları, fiyat ağırlığı 800, yorum kartı satır sayısı, ürün görsel oranı).
**Yöntem (yalnızca `getComputedStyle`, kaynak/CSS/görsel indirmeden):**
1. Sayfalar: ana sayfa, Giyim listesi, PDP, sepet — sayfa başına 1–2 yükleme.
2. Genişlikler: 1919 · 1600 · 1440 · 1280 · 1138 · 1024 · 768 · 413 (`browser_resize` + `browser_evaluate`).
3. Çıktı: `docs/DESIGN-MEASUREMENTS.md` tablosu (öğe | özellik | değer | genişlik | sayfa) + "ÇELİŞKİ" başlığı; `DESIGN-SYSTEM.md` değiştirilmez, öneri yazılır.
4. Kurallar: giriş/form gönderimi/satın alma yok, tarama yok, hız sınırına saygı.
**Önkoşul:** Playwright MCP'nin kilitli sürüme (0.0.84) alınması (şu an `@latest`).
