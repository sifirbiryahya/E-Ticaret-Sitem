# DEPLOY — Vercel ile dağıtım rehberi

Hedef ortam: **Vercel + Neon (PostgreSQL)**. Bu rehber önce **demo/test sitesi** (sahte ödeme, `PAYMENT_PROVIDER=demo`) için yazıldı;
gerçek satışa geçiş adımları ayrı bölümdedir (§10). Yasal/operasyonel maddeler için `docs/CHECKLIST-LAUNCH.md`.

> Durum notu: Bu adımlar yerelde `npm run build` + `next start` ile ve birim/e2e testleriyle doğrulandı; **gerçek bir Vercel
> dağıtımı henüz yapılmadı.** İlk dağıtımda §11 "Doğrulama" bölümünü eksiksiz çalıştırın.

## 1. Önkoşullar
- GitHub deposu (bu proje push edilmiş) ve bir Vercel hesabı.
- Neon veritabanı (zaten kullanılıyor). Üretim için **ayrı bir veritabanı/branch** önerilir; geliştirme verisiyle karışmasın.
- (İsteğe bağlı) Cloudflare R2 / S3 uyumlu kova: yönetim panelinden ürün görseli yüklemek için.
- Node: Vercel proje ayarında **Node.js 22.x** (`engines: >=22.12`).

## 2. Vercel projesi
1. Vercel → *Add New → Project* → GitHub deposunu içe aktar. Framework: **Next.js** (otomatik).
2. *Build Command* boş bırakılır: Vercel `package.json` içindeki **`vercel-build`** betiğini kullanır
   (`prisma generate && prisma migrate deploy && next build`) — her dağıtımda bekleyen migrasyonlar uygulanır.
   Migrasyonlar additive yazılır (geri alma SQL'i dosya sonunda yorumda). Otomatik migrasyon istemezseniz betikten
   `prisma migrate deploy` çıkarılıp elle `npm run db:deploy` çalıştırılır.
3. Ortam değişkenlerini §3'e göre girin, sonra *Deploy*.
4. **Preview dağıtımları:** üretim `DATABASE_URL`'ini yalnız **Production** ortamına tanımlayın (Preview/Development işaretlemeyin).
   `vercel-build` her dağıtımda `prisma migrate deploy` çalıştırdığı için Preview'a üretim veritabanı verilirse her PR önizlemesi canlı
   şemayı değiştirir ve canlı veriyi okur/yazar. Preview için ayrı bir Neon branch'i ve `PAYMENT_PROVIDER=demo` kullanın.
5. Ücretsiz **Hobby** plan **ticari kullanıma uygun değildir** (Vercel kullanım şartları): demo/portföy için olur,
   gerçek satış yapan mağaza için **Pro** gerekir.

## 3. Ortam değişkenleri
Değerleri **Project → Settings → Environment Variables**'a girin. Sırlar repoya girmez; `.env.example` yalnız adları taşır.

| Değişken | Zorunlu | Açıklama |
|---|---|---|
| `DATABASE_URL` | evet | Neon bağlantı dizesi (`postgresql://…`). Migrasyon için pooler URL'si bu projede çalıştı; sorun çıkarsa doğrudan (direct) URL kullanın |
| `BETTER_AUTH_SECRET` | evet | ≥ 32 karakter rastgele (`openssl rand -base64 32`). **Demo ödeme token'ı da bununla imzalanır**; değişirse açık ödemeler geçersiz olur |
| `BETTER_AUTH_URL` | evet | Sitenin https adresi, ör. `https://magazam.com` |
| `NEXT_PUBLIC_SITE_URL` | evet | Aynı https adres (sitemap, kanonik, OG, CSP/HSTS kararı) |
| `AUTH_IP_HEADER` | evet | Vercel'de `x-vercel-forwarded-for`. Tanımsızsa kupon/checkout/iletişim sınırı herkes için ortak kovada çalışır |
| `CRON_SECRET` | evet | ≥ 32 karakter rastgele. Vercel Cron, `/api/cron/maintenance` çağrısına `Authorization: Bearer …` olarak ekler |
| `PAYMENT_PROVIDER` | demo için | `demo` → sahte ödeme + "TEST MODU" uyarısı. **Gerçek mağazada TANIMSIZ olmalı** |
| `SEO_INDEXING` | hayır | Demo ödemeli site varsayılan olarak arama motorlarına KAPALIdır; bilerek açmak için `on`, her koşulda kapatmak için `off` |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | hayır | İkisi birlikte; yoksa "Google ile giriş" gizlenir |
| `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_PUBLIC_URL` | hayır* | Beşi birlikte (hepsi https). *Yoksa yönetim panelinde görsel yükleme 503 verir; yerel diske ASLA düşmez |
| `IYZIPAY_API_KEY`, `IYZIPAY_SECRET_KEY`, `IYZIPAY_BASE_URL` | gerçek ödeme | Yalnız §10'dan sonra. `IYZIPAY_BASE_URL=https://api.iyzipay.com` (sandbox: `https://sandbox-api.iyzipay.com`) |
| `CSP_REPORT_ONLY` | hayır | `1` → CSP engellemez, yalnız raporlar (ilk canlı doğrulama / sorun giderme) |
| **`E2E_TEST_MODE`** | **ASLA** | Üretimde/Vercel'de tanımlanmamalı (sahte ödeme + e-posta yakalama bunun arkasında) |

**Önemli — derleme zamanında okunanlar:** `NEXT_PUBLIC_SITE_URL`, `S3_PUBLIC_URL`, `IYZIPAY_API_KEY`, `PAYMENT_PROVIDER`
güvenlik başlıklarını (CSP / HSTS) ve görsel izinlerini **build sırasında** belirler. Bu değerleri değiştirince **yeniden dağıtım** (Redeploy) gerekir.

## 4. İlk veri ve ilk yönetici
1. **Demo ürünleri:** boş veritabanında katalog yoktur. Yerelden, üretim `DATABASE_URL` ile: `npm run db:seed`
   (idempotent; 30+ **örnek** ürün yükler — gerçek mağazada kendi ürünlerinizle değiştirilir/silinir).
2. **Yönetici:** siteden `/uye-ol` ile **kendiniz** üye olun, e-posta doğrulamasını yapın (e-posta sağlayıcısı bağlanana kadar
   doğrulama bağlantısı sunucu günlüğüne yazılır — bkz. §9), sonra üretim `DATABASE_URL` ile yerelden:
   `npm run admin:grant -- eposta@ornek.com`. (PowerShell: önce `$env:DATABASE_URL="…"`.) Başkasının önceden kayıt olduğu
   bir e-postayı yetkilendirmeyin (CHECKLIST G).
3. Test e-postalarını temizleyin: `DELETE FROM "User" WHERE email LIKE '%@e2e.invalid'` ve
   `DELETE FROM "ContactMessage" WHERE email LIKE '%@e2e.invalid'`.

## 5. Alan adı (`.com`) bağlama ve SSL
Vercel'in verdiği `*.vercel.app` adresi **sonradan kendi alan adınızla değiştirilebilir**; yeniden dağıtım gerekmez.
1. Alan adını bir kayıt kuruluşundan alın (`.com.tr` ek belge ister).
2. Vercel → proje → **Settings → Domains → Add** → `magazam.com`. Ardından `www.magazam.com` de ekleyin.
3. Vercel'in gösterdiği DNS kayıtlarını kayıt kuruluşunda girin (kök için A kaydı, `www` için CNAME; **değerleri Vercel ekranından kopyalayın**,
   zamanla değişebilir). Yayılma dakikalar–saatler sürebilir.
4. Birini **birincil** seçin (genelde kök); diğeri 308 ile ona yönlenir. SSL sertifikası **otomatik** verilir/yenilenir.
5. `BETTER_AUTH_URL` ve `NEXT_PUBLIC_SITE_URL` değerlerini yeni https adrese çevirip **Redeploy** edin.
6. Google girişi kullanıyorsanız: Google Cloud → OAuth istemcisi → *Authorized JavaScript origins* `https://magazam.com`,
   *Authorized redirect URIs* `https://magazam.com/api/auth/callback/google`.
7. Proje adını değiştirmek (**Settings → General → Project Name**) `*.vercel.app` adresini kısaltır.

## 6. Zamanlanmış iş (cron)
`vercel.json` günlük 03:00 (UTC) `/api/cron/maintenance` çağırır: 24 saatten eski ödenmemiş siparişleri iptal eder,
180 günden eski okunmuş iletişim mesajlarını siler, iadesi takılan ödemeleri sayıp günlüğe `REFUND_FAILED - ELLE IADE` yazar. Hobby planda günde bir çalışma yeterlidir.
Elle sınama: `curl -H "Authorization: Bearer $CRON_SECRET" https://magazam.com/api/cron/maintenance` → `{"ok":true,…}`.
Sır olmadan 401 döner. Günlüğü *Project → Logs* üzerinde `maintenance` ile izleyin.

## 7. Veritabanı yedekleme ve geri yükleme
- **Neon:** *Branches / Restore* ile zamana geri dönüş (PITR; plana göre 24 saat–30 gün). Üretimden önce geri yükleme **bir kez deneyin**:
  Neon konsolunda geçmiş bir an için yeni bir branch oluşturun, `DATABASE_URL`'i geçici olarak ona çevirip siteyi açıp doğrulayın.
- **Elle günlük dosya yedeği** (bağımsız kopya): `pg_dump --format=custom --no-owner "$DATABASE_URL" -f yedek-$(date +%F).dump`.
  Geri yükleme: boş bir veritabanına `pg_restore --no-owner --dbname "$YENI_URL" yedek-….dump`. Uzantılar (`unaccent`, `pg_trgm`) migrasyonlarla gelir;
  boş bir veritabanına doğrudan `pg_restore` yerine önce `npm run db:deploy` çalıştırmak daha güvenlidir.
- Yedek dosyaları **kişisel veri** içerir (KVKK): şifreli, erişimi kısıtlı yerde tutun.

## 8. Geri alma (rollback)
1. **Kod:** Vercel → *Deployments* → önceki başarılı dağıtım → **Instant Rollback / Promote**. Saniyeler içinde geçer.
2. **Şema:** Migrasyonlar additive olduğundan eski kod çoğunlukla yeni şemayla çalışır; bu yüzden önce kodu geri alın. Şemayı geri almak gerekirse
   ilgili `prisma/migrations/*/migration.sql` dosyasının sonundaki "Rollback" SQL'ini elle çalıştırın (önce yedek alın).
3. **Veri:** Bozulma varsa §7'deki Neon geri yükleme.
4. Geri almadan sonra: `/` , `/urun/…`, `/odeme` (demo) ve `/yonetim` elle açılıp kontrol edilir.

## 9. E-posta
Şu an **e-posta sağlayıcısı bağlı değil**: üyelik doğrulama / şifre sıfırlama bağlantıları ve sipariş bildirimleri sunucu günlüğüne yazılır
(`server/mailer.ts`). Test sitesinde doğrulama bağlantısını Vercel *Logs* ekranından alırsınız. Gerçek mağazada sağlayıcı (örn. Resend — kurmadan önce sorulur)
bağlanmalı; gönderim alan adı için **SPF + DKIM (+ DMARC)** kayıtları DNS'e eklenir. İletişim formu mesajları **Yönetim → Mesajlar**'da okunur.

## 10. Gerçek ödemeye (iyzico) geçiş
Demo kip sahte ödeme alır; gerçek satışta kapatılmalıdır. Sıra:
1. İşletme/iyzico başvurusu onaylanır; **sandbox anahtarlarıyla** başarılı / kötü kart / 3D iptal / çift tıklama / aynı callback iki kez senaryoları denenir.
2. Üretimde `PAYMENT_PROVIDER` **silinir**; `IYZIPAY_API_KEY`, `IYZIPAY_SECRET_KEY`, `IYZIPAY_BASE_URL=https://api.iyzipay.com` girilir; **Redeploy**
   (CSP'ye iyzico alan adları ancak bu durumda eklenir ve gömülü form için `unsafe-eval` açılır).
3. İlk canlı doğrulamada `CSP_REPORT_ONLY=1` ile deneyin; konsolda iyzico kaynaklı engelleme yoksa kaldırın. Gerekirse `src/lib/security-headers.ts` `IYZICO_SOURCES` listesine
   gerçekte kullanılan alan adı eklenir (joker `*` kullanmayın).
4. iyzico panelinde webhook: `https://magazam.com/api/payments/iyzico/webhook`; imza (`X-IYZ-SIGNATURE-V3`) iyzico'dan etkinleştirilir.
5. Düşük tutarlı gerçek ödeme + iade provası. `docs/CHECKLIST-LAUNCH.md` §D, §F, §G tamamlanmadan canlıya çıkılmaz.

## 11. Dağıtım sonrası doğrulama
- [ ] Ana sayfa, bir ürün, sepet, `/odeme` açılıyor; demo kipte "TEST MODU" görünüyor (gerçekte görünmemeli).
- [ ] `curl -I https://magazam.com/` → `Content-Security-Policy`, `X-Frame-Options: DENY`, `Strict-Transport-Security` var.
- [ ] Tarayıcı konsolunda CSP hatası yok (`CSP_REPORT_ONLY=1` ile de bakılabilir).
- [ ] `/robots.txt`: demo ödemede `Disallow: /`; gerçek mağazada `Sitemap:` satırı var. `/sitemap.xml` ürünleri listeliyor (gerçek mağazada).
- [ ] `/yonetim` oturumsuz → girişe yönlenir; yönetici dışı hesap erişemez.
- [ ] Sunucu günlüğünde `AUTH_IP_HEADER tanımsız` uyarısı **yok**.
- [ ] Cron elle çağrılınca `ok:true`; sırsız 401.
- [ ] İletişim formu bir mesaj gönderiyor, Yönetim → Mesajlar'da görünüyor.

## 12. CI (GitHub Actions)
`.github/workflows/ci.yml`: her `push`/PR'da Node 22 + Postgres servisiyle `npm ci → prisma generate → migrate deploy → seed → npm run check → npm run build`.
Playwright e2e ayrı ve elle tetiklenir (*Actions → CI → Run workflow → run_e2e*). CI'daki veritabanı atılabilirdir; üretim sırları CI'da kullanılmaz.

## 13. Sık karşılaşılanlar
- **Build `DATABASE_URL` hatası:** Vercel'de değişken *Production* ortamı için de işaretli mi? `prisma generate` bile bu değişkeni ister.
- **Görseller yüklenmiyor (yönetim):** `S3_*` beşlisi eksik/hatalı; ayrıca kova CORS'unda yönetim alan adından `PUT` + `Content-Type` izni gerekir.
- **Çok sayıda 429:** `AUTH_IP_HEADER` yanlış başlığı gösteriyor olabilir.
- **Arama motoru siteyi görmüyor:** demo ödeme açık olduğu için bilerek kapalı (`SEO_INDEXING=on` ile açılır).
- **VPS / Coolify alternatifi:** Bu projede Docker/standalone çıktısı hazırlanmadı. Gerekirse `output: "standalone"` + `Dockerfile` eklenir; IP başlığı ters vekile göre (`AUTH_IP_HEADER`), cron için sistem crontab'ı `curl` ile §6'daki çağrıyı yapar.
