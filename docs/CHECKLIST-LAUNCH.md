# CHECKLIST-LAUNCH — Yayına çıkış kontrol listesi

> Bu liste hukuki/mali danışmanlık değildir. Yasal maddeleri güncel mevzuata göre
> bir muhasebeci veya avukatla doğrula.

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
