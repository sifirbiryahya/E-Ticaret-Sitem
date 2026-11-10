# ARCHITECTURE

## 1. Genel yaklaşım
Tek Next.js 16 uygulaması (modüler monolit): vitrin + hesap + ödeme + yönetim paneli.
Veri: PostgreSQL (Prisma 7). Kimlik: Better Auth. Ödeme: iyzico Checkout Form. Görsel: S3 uyumlu depolama (Cloudflare R2 önerilir).
Karar ilkesi: önce basitlik; ölçek ihtiyacı doğunca ayrıştır.

## 2. Render ve önbellek
| Sayfa | Strateji |
|---|---|
| Ana sayfa, koleksiyon/kategori, PDP | Server Component + ISR (`export const revalidate = 300`); ürün/stok değişince `revalidateTag` / `revalidatePath` |
| Listeleme sonsuz kaydırma | `/api/products` (route handler) ya da server action, imleç (cursor) tabanlı sayfalama |
| Sepet, çekmece | İstemci (Zustand + localStorage); fiyat/stok doğrulaması sunucuda |
| Hesap, ödeme, yönetim | Dinamik (`cookies()`), önbelleksiz |
`cacheComponents` / `use cache` KAPALI kalır (yeni model; sürüm riski). Gerekirse Context7 ile Next 16.4 dokümanına bak.

## 3. Klasör yapısı
```
src/
  app/
    (shop)/            layout: header + footer (kayan şeritler yalnız ana sayfada)
      page.tsx · koleksiyon/[slug] · kategori/[...slug] · urun/[slug] · sepet · ara
      giris · uye-ol · hesabim/…
    (checkout)/        sade layout (header/footer yok)
      odeme · odeme/hata · siparis/[no]/tesekkurler
    (admin)/yonetim/…  korumalı
    api/               auth/[...all] · payments/iyzico/callback · payments/iyzico/webhook · products · cart/price · varyantlar
    styleguide/        geliştirme ortamı için bileşen vitrini
  components/  ui · shop · layout · admin
  config/      site.ts · navigation.ts · shipping.ts
  lib/         money.ts · cart.ts · pricing.ts · validators/ · auth.ts · auth-client.ts · env.ts · payments/iyzico.ts
  server/      products.ts · orders.ts · reviews.ts · search.ts  ("server-only")
  generated/   prisma istemcisi (Prisma 7 çıktısı)
prisma/        schema.prisma · seed.ts · migrations/
proxy.ts       (Next 16; yönetim/hesap rota koruması — hafif kontroller)
```

## 4. Veri akışları
**Sepet**
1. İstemci: `useCart` (Zustand, `persist` `cart-v1`, sürüm 2, `sanitizeLines`) → `{variantId, qty, upsellOf?, seenPriceMinor?}` listesi. Çapraz satış satırı `upsellOf` ile ana varyanta bağlıdır (ana silinince gider). Fiyat/stok localStorage'da TUTULMAZ.
2. Çekmece açılışında ve `/sepet`'te `POST /api/cart/price` (`src/server/cart.ts` → saf `lib/cart-pricing.ts`): `variantId`'leri DB'den okur, güncel ad/görsel/fiyat/stok/çapraz satış indirimi döner (indirim yalnız ana ürünün `upsellProductId` ilişkisi doğruysa). Adet stoğa kırpılır, tükenen satır toplamdan çıkar ve ödeme adımı kapanır, yayında olmayan satır silinir; `seenPriceMinor` yalnız "fiyat güncellendi" uyarısı için. Hızlı ekle paneli bedenleri `GET /api/varyantlar?slug=`'tan alır. Ödeme öncesi (Faz 10) sunucu yine DB'den yeniden hesaplar.
3. Girişli kullanıcı: sepet localStorage'da kalır, giriş sonrası birleştirme yok (MVP). İstenirse `Cart` tablosu sonra.

**Ödeme (iyzico Checkout Form)**
1. `/odeme` adım 1–2: adres + kargo istemci formu → `createCheckoutSession` server action.
2. Sunucu: sepeti DB'den yeniden fiyatlar (kupon, kargo dahil) → `Order(PENDING_PAYMENT)` + `OrderItem` snapshot oluşturur → iyzico `checkoutFormInitialize` (conversationId = sipariş no, basketItems, buyer, adresler, `callbackUrl`) → `token` kaydedilir → form içeriği/URL döner.
3. İstemci iyzico formunu gösterir (3D Secure zorunlu).
4. iyzico `callbackUrl`'e POST eder (token) → sunucu `checkoutForm.retrieve(token)` ile sonucu sorgular; **doğrula:** `status=success`, `paymentStatus=SUCCESS`, `conversationId`/`basketId` eşleşmesi, `paidPrice == order.totalMinor/100`.
5. Başarılıysa tek DB işleminde: `Order=PAID`, stok düş (`UPDATE … WHERE stock >= qty`, aksi halde iade akışı), `Payment` kaydı. İdempotent (aynı token ikinci kez gelirse no-op). → `/siparis/[no]/tesekkurler`.
6. Webhook (`/api/payments/iyzico/webhook`) yedek bildirim; imza/doğrulama dokümana göre; aynı idempotent fonksiyonu çağırır.
7. Yerelde callback için herkese açık HTTPS gerekir → geçici tünel (cloudflared/ngrok). Sandbox anahtarları ile geliştir; canlı anahtarlar yalnızca prod ortamında.

**Faz 10 backend uygulaması (ödeme):** `lib/checkout.ts` (toplam + iyzico kalem dağıtımı; yuvarlama `pricing.allocateProportionally`) · `lib/validators/checkout.ts` (zod; fiyat alanı YOK) · `lib/coupon.ts` · `lib/payments/{iyzico-result,provider,iyzico,fake-provider}.ts` · `lib/order-payment.ts` (karar çekirdeği) · `lib/order-access.ts` (imzalı sipariş çerezi) · `server/{checkout,coupons,rate-limit,order-payments,order-access}.ts` · rotalar `api/payments/iyzico/{callback,webhook}`, `api/checkout/coupon`, server action `(checkout)/odeme/actions.ts`.
Akış: `createCheckoutSession` (oran sınırı → zod → `getCartPricing` DB'den → kupon → toplam → tek tx'te `Order(PENDING_PAYMENT)+OrderItem+Payment(INIT)`, no = `nextval('order_number_seq')` → iyzico form → `token` kaydı) → callback POST (yalnız `token`) → `markOrderPaid(token)`: `retrieve` → `verifyRetrieve` (status, paymentStatus, conversationId, basketId, paidPrice==total, currency, fraudStatus) → tek tx: `Payment INIT→SUCCESS` koşullu kilit + `UPDATE Variant SET stock=stock-qty WHERE stock>=qty` + kupon sayacı + `Order→PAID`. Stok yetmezse tx geri alınır → `Payment→STOCK_FAILED` talebi → iptal/iade → `Order→CANCELLED`. Kart reddi: `Payment→FAILURE`, sipariş `PENDING_PAYMENT` kalır. Tekrar gelen token (yenileme/webhook) kayıtlı sonucu döner.
Sahte sağlayıcı yalnız `E2E_TEST_MODE=1` + yerel `NEXT_PUBLIC_SITE_URL`/`BETTER_AUTH_URL` + canlı iyzico adresi seçili değilken (`lib/env.ts: isFakePaymentProviderAllowed`).

**Kimlik (Better Auth)**
E-posta/şifre (e-posta doğrulamalı) + Google OAuth. Oturum çerezi `httpOnly`, `secure`, `sameSite=lax`. Prisma adapter. `app/api/auth/[...all]/route.ts`.
Rota koruması: `proxy.ts` yalnızca çerez varlığı gibi hafif kontrol; **asıl yetki kontrolü sunucu bileşeni/action içinde** (`requireUser()`, `requireAdmin()`).
Yönetici: `User.role = "ADMIN"`; ilk yönetici seed ya da env ile.
**Faz 9 uygulaması:** `lib/auth.ts` (`getAuth()` tembel tekil; `BETTER_AUTH_*` `getAuthEnv()` ile ayrı doğrulanır → vitrin sayfaları secret'sız da çalışır) · `lib/auth-client.ts` · `server/session.ts` (`getSession` `cache`'li, `requireUser(next)`, `requireAdmin` → ADMIN değilse 404) · `proxy.ts` matcher `/hesabim`, `/yonetim`. `role`/`phone` istemciden atanamaz (`input:false`); `termsAccepted` kayıtta `hooks.before` ile sunucuda zorunlu; parola politikası (≥ 8, harf+rakam) kayıt/sıfırlama/değiştirmede aynı hook'ta. Oran sınırı `database` depolu (`rate_limit` tablosu), geliştirmede de açık. **Header oturum okumaz** (ISR bozulmasın): kullanıcı ikonu her zaman `/giris`, geçerli oturumda o sayfa `/hesabim`'e yönlendirir. Hesap verisi (adres, sipariş) her sorguda `userId` ile sınırlı (IDOR). E-posta: `server/mailer.ts` şimdilik konsol (Faz 10'da sağlayıcı); `E2E_TEST_MODE=1` ya da production dışı → bellekte yakalanır ve dev-only `/api/dev/last-mail` ile okunur.

## 5. Ortam değişkenleri (`src/lib/env.ts` içinde zod ile doğrulanır; `.env.example` güncel tutulur)
```
DATABASE_URL=
BETTER_AUTH_SECRET=
BETTER_AUTH_URL=http://localhost:3000
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
IYZIPAY_API_KEY=
IYZIPAY_SECRET_KEY=
IYZIPAY_BASE_URL=https://sandbox-api.iyzipay.com
NEXT_PUBLIC_SITE_URL=http://localhost:3000
S3_ENDPOINT= S3_BUCKET= S3_ACCESS_KEY_ID= S3_SECRET_ACCESS_KEY= S3_PUBLIC_URL=
RESEND_API_KEY=            # opsiyonel
```

## 6. Güvenlik temel çizgisi
- zod doğrulama her sınırda; HTML içerik `sanitize-html` ile temizlenir.
- Güvenlik başlıkları (`next.config`): CSP (iyzico alan adları dahil), `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `frame-ancestors`.
- Oran sınırlama: giriş, kayıt, parola sıfırlama, kupon deneme, checkout oturumu.
- Para: kuruş `Int`; yuvarlama tek yerde (`pricing.ts`), testli.
- Admin işlemleri audit log (kim, ne, ne zaman).
- Loglarda kişisel veri/kart bilgisi yok; hata izleme (Sentry) opsiyonel.

## 7. Test stratejisi
- Vitest (node): `money`, `pricing` (indirim, çapraz satış, kargo eşiği, yuvarlama), `cart`, validatörler, iyzico yanıt doğrulama fonksiyonları.
- Playwright e2e: gezinti → sepete ekle → çekmece → ödeme (iyzico sandbox) → sipariş; giriş/çıkış; filtreleme.
- Görsel: `/visual-diff` + Playwright ekran görüntüsü (1919/1138/413) referansla karşılaştırma raporu.
- Erişilebilirlik: `@axe-core/playwright` ana sayfa, liste, PDP, sepet, ödeme.
- CI (GitHub Actions): `npm ci` → `check` → `build` → e2e (opsiyonel).

**Faz 11 uygulaması (yönetim):** `app/(admin)/yonetim/**` ayrı route grubu (mağaza header/footer yok); layout `requireAdmin()` + her sayfa/action'da yeniden `requireAdmin()`; route handler'lar `adminApiGuard` (Origin + 401/403). Her yazma `$transaction` içinde değişiklik + `writeAudit` (`server/audit.ts`); farklar saf `lib/admin/audit-diff.ts`. Saf mantık `lib/admin/*` (şemalar, durum makinesi, görsel kuralları, SigV4) Vitest'li. Vitrin tazeleme tek yerde `server/revalidate.ts` (`revalidatePath("/", "layout")`). Görsel yükleme iki aşamalı: `/api/yonetim/gorsel/imza` (R2 ön imzalı PUT ya da yerel PUT) → `tamamla` (sharp ile gerçek doğrulama + LQIP). Depolama kipleri `r2` / `local` (yalnız geliştirme) / `disabled` (`lib/env.ts parseStorageEnv`). İlk yönetici `npm run admin:grant`. `User.role` hâlâ düz string (`isAdminRole` tek karar noktası).

## 8. Performans bütçesi
LCP < 2.5 s (4G, orta cihaz) · CLS < 0.1 · INP < 200 ms · ilk yük JS < 180 KB gz (ana sayfa).
Hero görseli `priority`, diğerleri lazy + blur placeholder; fontlar `next/font` (self-host); Embla/Zustand dışında ağır kütüphane yok.
