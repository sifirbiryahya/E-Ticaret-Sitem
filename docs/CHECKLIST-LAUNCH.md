# CHECKLIST-LAUNCH — Yayına çıkış kontrol listesi

> Bu liste hukuki/mali danışmanlık değildir. Yasal maddeleri güncel mevzuata göre
> bir muhasebeci veya avukatla doğrula.

## Faz 12 sonrası durum (2026-11-11)
**Yapıldı / doğrulandı:** `check` + `build` + tam e2e yeşil (A-1) · güvenlik başlıkları + CSP demo/yerel kipte çalışıyor, konsol CSP hatası yok (A-5; iyzico alan adları gerçek sağlayıcıda DOĞRULANMADI) · oran sınırı: giriş, kayıt, kupon, checkout, iletişim, herkese açık API'ler (A-6) · yönetim yalnız ADMIN, oturumsuz yönlendirme/401 (A-7) · `.env` repoda yok (`.gitignore`), `.env.example` KULLANICIDA güncellenecek (A-8) · title/description/OG/Twitter, `sitemap.ts`, `robots.ts`, filtreli URL `noindex,follow`, Product/BreadcrumbList/Organization JSON-LD (C — Rich Results Test canlıda) · axe: tüm sayfalarda kritik/ciddi ihlal yok, klavye turu ve odak halkası denetlendi (B-3) · kontrast: `--color-fg-muted` koyu zeminde ≥ 5,5:1 (B-4) · çerez bandı + KVKK/çerez/kargo-iade yer tutucu sayfaları (D'nin teknik kısmı).
**Açık (sen/dış bağımlılık):** B-1 resmî `/visual-diff` (yeni sayfalar REF-YOK) · B-2 Lighthouse puanı ölçülmedi, JS bütçesi 180 KB aşımı · B-5 gerçek cihaz denemesi · B-6 404/500 tasarım turu · A-2/A-3 iyzico sandbox · A-9 e-posta sağlayıcısı · A-10…A-12 Google OAuth, IP başlığı (`AUTH_IP_HEADER`), e2e kullanıcı temizliği · A-13/14 yedek geri yükleme provası (DEPLOY §7), hata/uptime izleme · C-4 301'ler, C-5 Search Console · **D bölümünün tamamı** (işletme/vergi, ETBİS, satıcı bilgileri `siteConfig.contact`, gerçek yasal metinler ve `TERMS_VERSION`, fatura, kargo anlaşması, sipariş e-postaları, müşteri hizmetleri) · E yayın günü · F, G'deki işaretsiz maddeler (özellikle `PAYMENT_PROVIDER=demo` kapatma, yönetici oturumu süresi/2FA, R2 CORS).

## A. Teknik
- [ ] `npm run check` yeşil, `npm run build` hatasız, e2e geçti
- [ ] iyzico **sandbox** ile tam akış: başarılı ödeme, başarısız kart, 3D iptal, çift tıklama, callback tekrarı (idempotency)
- [ ] Canlı iyzico anahtarları yalnızca prod ortam değişkeninde; sandbox ↔ canlı URL ayrımı doğrulandı
- [ ] Ödemede fiyat/stok sunucuda yeniden hesaplanıyor (DevTools ile fiyat değiştirme denemesi başarısız)
- [ ] Güvenlik başlıkları + CSP (iyzico alan adları) çalışıyor; konsolda CSP hatası yok
- [ ] Oran sınırlama: giriş, kayıt, kupon, checkout
- [ ] Yönetim paneli yalnızca ADMIN; oturumsuz erişim 401/yönlendirme
- [ ] `.env` repoda yok; `.env.example` güncel; sırlar döndürüldü (rotate)
- [ ] **Üyelik (Faz 9):** gerçek e-posta sağlayıcısı bağlı (Faz 10) — o zamana kadar doğrulama/sıfırlama e-postaları yalnız konsola yazılır, canlıda hiç gitmez
- [ ] Prod ortamında `E2E_TEST_MODE` TANIMLI DEĞİL (tanımlıysa e-posta bağlantıları `/api/dev/last-mail` üzerinden okunabilir); `BETTER_AUTH_SECRET` ≥ 32 karakter rastgele, `BETTER_AUTH_URL` canlı HTTPS adresi
- [ ] Google OAuth: canlı alan adı "Authorized JavaScript origins" ve `https://<alan>/api/auth/callback/google` yönlendirme URI'si eklendi; OAuth ekranı "In production"a alındı
- [ ] Oran sınırı istemci IP'sini doğru okuyor (barındırıcının güvenilir IP başlığı; `x-forwarded-for` sahteciliği engelli)
- [ ] E2E test kullanıcıları temizlendi: `DELETE FROM "User" WHERE email LIKE '%@e2e.invalid'`
- [ ] Veritabanı yedekleme (günlük) ve geri yükleme denendi
- [ ] Hata izleme + uptime izleme kuruldu (opsiyonel ama önerilir)

## B. Kalite
- [ ] `/visual-diff`: tüm sayfalar 1919/1138/413'te P0/P1 fark yok
- [ ] Lighthouse (mobil): Performans ≥ 85, Erişilebilirlik ≥ 95, SEO ≥ 95; LCP < 2.5 s, CLS < 0.1
- [ ] axe taraması: kritik/ciddi ihlal yok; klavye ile tüm akış yapılabiliyor; odak halkası görünür
- [ ] Kontrast: muted metinler (`--color-fg-muted`) koyu zeminde AA (4.5:1) — gerekirse açılaştırıldı
- [ ] Gerçek cihazlarda (iOS Safari, Android Chrome) sepet çekmecesi, menü, ödeme formu denendi
- [ ] 404 / 500 / boş durumlar / çevrimdışı hata mesajları tasarıma uygun

## C. SEO
- [ ] Sayfa başına `title` + `description`; Open Graph / Twitter kartları
- [ ] `sitemap.xml`, `robots.txt`; filtreli URL'ler `noindex,follow`
- [ ] Product / BreadcrumbList / Organization JSON-LD (Rich Results Test ile doğrula)
- [ ] 301 yönlendirmeleri (eski site varsa), kanonik URL'ler
- [ ] Google Search Console + analitik (çerez onayı sonrası yükleme)

## D. Türkiye'ye özgü yasal/operasyonel (doğrulanacak)
- [ ] İşletme türü (şahıs/şirket), vergi levhası, banka hesabı; ödeme sağlayıcı başvurusu (iyzico/PayTR) onaylandı
- [ ] ETBİS kaydı (muafiyet koşullarını muhasebeciyle kontrol et)
- [ ] Footer'da satıcı bilgileri: unvan, adres, e-posta, telefon, vergi dairesi/no (MERSİS varsa)
- [ ] **Mesafeli Satış Sözleşmesi** + **Ön Bilgilendirme Formu**: ödeme adımında onay kutusu ve sipariş e-postasında kopya
- [ ] **Cayma/iade koşulları** (14 gün; hijyen/kozmetik ürünlerde açılmış ürün istisnası) "Kargo ve İade" sayfasında net
- [ ] **KVKK Aydınlatma Metni**, Gizlilik Politikası, **Çerez Politikası + çerez onay bandı** (analitik/pazarlama çerezleri onaya bağlı)
- [ ] Üyelikte açık rıza/ticari ileti onayı ayrı ve işaretsiz başlar
- [ ] Fatura süreci (e-arşiv/e-fatura) ve kargo firması anlaşması hazır
- [ ] Sipariş e-postaları: onay, kargoya verildi, (iade/iptal)
- [ ] Müşteri hizmetleri iletişim yolu (e-posta/WhatsApp) ve yanıt süreleri sayfada

## E. Yayın günü
- [ ] Alan adı + SSL, `www`/kök yönlendirmesi; e-posta gönderim alan adı doğrulaması (SPF/DKIM)
- [ ] Gerçek ürünlerle son seed/içe aktarma; test siparişleri temizlendi
- [ ] Bir gerçek düşük tutarlı ödeme + iade ile uçtan uca prova
- [ ] İzleme ekranı açık; geri alma (rollback) planı biliniyor

## F. Ödeme (Faz 10) — canlıya çıkmadan ZORUNLU
- [ ] **Demo ödeme KAPALI:** `PAYMENT_PROVIDER=demo` GERÇEK bir mağazada TANIMSIZ olmalı (sahte ödeme sipariş "Ödendi" yapar, para almaz). Test/demo sitede ise tanımlı olmalı ve "TEST MODU" uyarısı görünür kalmalı. Gerçek kart sağlayıcısı seçilince aşağıdaki iyzico maddeleri o sağlayıcının eşdeğerleriyle değiştirilir.
- [ ] **`AUTH_IP_HEADER`** barındırıcının güvenilir istemci-IP başlığına ayarlandı (ör. `x-vercel-forwarded-for`, `cf-connecting-ip`). Tanımsızsa production'da kupon/checkout oran sınırı IP'yi GÜVENMEZ ve herkes için ortak sıkı kovada çalışır (kullanıcılar birbirini engeller) — uygulama bunu başlangıçta uyarıyla loglar.
- [ ] **iyzico webhook imzası** (`X-IYZ-SIGNATURE-V3`) hesapta etkinleştirildi (entegrasyon@iyzico.com) ve webhook URL'i `https://<alan>/api/payments/iyzico/webhook` olarak tanımlandı. Canlı iyzico + production'da imzasız webhook 401 döner; imza etkin değilse webhook yedeği çalışmaz (yalnız callback kalır).
- [ ] **`E2E_TEST_MODE` production'da TANIMSIZ** (sahte ödeme sağlayıcısı ve e-posta yakalama bunun arkasında). Sahte sağlayıcı ayrıca `NEXT_PUBLIC_SITE_URL` + `BETTER_AUTH_URL` yerel değilse ve barındırıcı işareti (VERCEL, NETLIFY, RENDER…) varsa kapalıdır, ama bu tek savunma olmamalı.
- [ ] `IYZIPAY_BASE_URL=https://api.iyzipay.com`, `IYZIPAY_API_KEY`, `IYZIPAY_SECRET_KEY`, `NEXT_PUBLIC_SITE_URL` (https) production'da AÇIKÇA tanımlı; sandbox anahtarı canlıya karışmadı.
- [ ] **CSP / `connect-src`, `script-src`, `frame-src`, `form-action`** iyzico alan adlarını (`*.iyzipay.com`, `*.iyzico.com`) kapsıyor (Faz 12 güvenlik başlıkları; gömülü form betiği bunlara ihtiyaç duyar) — bir allow-list olarak yönetilir, `*` değil.
- [ ] **`PENDING_PAYMENT` temizliği:** süresi dolan (örn. > 24 saat) ödenmemiş siparişleri/ödeme kayıtlarını silen ya da iptal eden zamanlanmış iş (cron) kuruldu.
- [ ] **`REFUND_FAILED` mutabakatı:** `Payment.refundStatus IN ('REFUND_FAILED','PENDING_REFUND')` kayıtları için günlük kontrol/uyarı; log'da `REFUND_FAILED - ELLE IADE` satırı izleniyor. Otomatik yeniden deneme yalnız aynı token'a callback/webhook tekrarında yapılır; takılı kalanlar iyzico panelinden elle iade edilir.
- [ ] **Gerçek yasal metinler:** `/mesafeli-satis-sozlesmesi` ve `/on-bilgilendirme-formu` TASLAK yer tutucu; avukat onaylı metinle değiştirildi ve `TERMS_VERSION` (`src/lib/validators/checkout.ts`) güncellendi (siparişe onay sürümü yazılır).
- [ ] **Sipariş e-postası sağlayıcısı** bağlandı (şu an konsol/yakalama). Bağlanana kadar teşekkür sayfası "e-posta gönderildi" demez ("iletilecektir").
- [ ] `src/data/tr-locations.json` (üçüncü taraf, MIT) resmî il/ilçe listesiyle karşılaştırıldı (`docs/DATA-SOURCES.md`).
- [ ] Sandbox ile başarılı / kötü kart / 3D iptal / stok yarışı / aynı callback iki kez senaryoları denendi; ardından canlıda düşük tutarlı ödeme + iade provası.

## G. Yönetim paneli (Faz 11) — canlıya çıkmadan ZORUNLU
- [ ] **İlk yönetici:** siteden üye olup e-postayı doğruladıktan sonra sunucuda `npm run admin:grant -- <eposta>` (rol istemciden atanamaz; betik oturumları kapatır ve AuditLog'a yazar). Gereksiz yönetici hesabı yok; ayrılan yönetici `--revoke` ile düşürüldü.
- [ ] **Görsel depolama (R2/S3):** `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_PUBLIC_URL` (hepsi https) production'da tanımlı. Eksikse yükleme 503 verir — yerel diske ASLA düşmez (`parseStorageEnv`). Anahtar yalnız bu kovaya yazma yetkili olmalı.
- [ ] **Kova CORS:** yönetim alan adından `PUT` + `Content-Type` başlığına izin ver (tarayıcı ön imzalı URL'ye doğrudan yükler). Kova herkese okunur (`S3_PUBLIC_URL`) ama yazma kapalı.
- [ ] **Kova yaşam döngüsü:** `tamamla` adımında reddedilen/yetim nesneler silinmez (ön imzalı yazma sunucudan silinemez); `products/` ve `collections/` altında yetim temizliği için yaşam döngüsü kuralı önerilir.
- [ ] **CSP:** `img-src` `S3_PUBLIC_URL` alan adını içeriyor (Faz 12 güvenlik başlıkları); `next.config.ts` `images.remotePatterns` aynı alan adından türer (build/başlatma anında okunur).
- [ ] **`.uploads/` ve `/api/gorsel/yerel`** yalnız geliştirme/yerel e2e içindir; production'da bu uçlar 404 verir (depolama kipi `r2`/`disabled`).
- [ ] **Gerçek iade:** panelde "İade edildi" yalnızca KAYIT tutar; iyzico'da iadeyi başlatmaz. İade, sandbox doğrulaması sonrası otomasyona bağlanana kadar iyzico panelinden elle yapılır (Faz 10 sandbox doğrulaması hâlâ AÇIK).
- [ ] **"Kargolandı" e-postası** yok (e-posta sağlayıcısı bağlı değil); müşteriye takip no şimdilik hesabından görünür.
- [ ] `/api/urunler` ve `/api/ara` `s-maxage=30, stale-while-revalidate=30`: yönetimden yapılan değişiklik listeleme API'sinde en geç ≈ 1 dk içinde görünür (ana sayfa/PDP/kategori anında; `revalidatePath("/", "layout")`).
- [ ] **Yönetici hesabını KENDİN aç:** `admin:grant` yalnız e-posta doğrulamasına bakar. Başkası o e-postayla önceden kayıt olduysa (pre-hijack) hesap onun parolasıyla "doğrulanmış" olabilir → yönetici adayı hesabı bizzat oluşturup doğrulamalı, sonra yetkilendirilmeli; şüphede parola sıfırlatılır.
- [ ] **Yönetici oturumu (Faz 12):** oturum 30 gün (Better Auth varsayılanı), hesap bazlı giriş sınırı ve 2FA/"fresh session" yok. Yönetim için daha kısa oturum (8–12 saat) + yeniden doğrulama + `X-Frame-Options: DENY` / `frame-ancestors 'none'` (onay penceresi ve durum düğmeleri clickjacking'e açık olmasın) eklenmeli.
- [ ] **Ön imzalı PUT penceresi (300 sn):** `tamamla` doğrulamasından sonra aynı URL ile nesne yeniden yazılabilir (yalnız yetkili yönetici, XSS yok: `Content-Type` imzalı). Kova yaşam döngüsü + gerekirse nesne hash/ETag kaydı (Faz 12).
