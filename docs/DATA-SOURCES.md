# DATA-SOURCES — Dışarıdan alınan veri setleri

## `src/data/tr-locations.json` — il / ilçe listesi
- **İçerik:** 81 il (plaka kodu + ad) ve ilçeleri (toplam 973 ilçe). Biçim: `[{ "plate": 1, "name": "Adana", "districts": ["Aladağ", …] }, …]`; ilçeler `tr` sıralamasıyla.
- **Kaynak:** `ubeydeozdmr/turkiye-api` — `datasets/provinces.json` + `datasets/districts.json` (2025 veri seti)
  <https://github.com/ubeydeozdmr/turkiye-api> · commit `a0ad8351cb52153e7a92aa7ba9a5bc1e3294da8d`.
  Deponun belgelediği asıl kaynaklar: TÜİK MEDAS, PTT Kargo posta kodu verisi.
- **Lisans:** MIT (Copyright (c) 2022-2026 Ubeyde Emir Özdemir). Lisans metni kaynak depoda `LICENSE`. Yalnız il/ilçe adları ve plaka kodu alındı; nüfus, alan, koordinat, mahalle verisi alınmadı.
- **Alındığı tarih:** 2026-11-10.
- **Dönüşüm:** `provinces.json` + `districts.json` → (`plate` = `id`, `name`, ilçe adları tekilleştirilip `localeCompare(…, "tr")` ile sıralandı). Başka düzenleme yok.
- **Doğrulama notu:** Bu bir üçüncü taraf derlemesidir, resmî (MERNİS/NVİ/PTT) veri DEĞİLDİR. İdari yapı değişince (yeni ilçe vb.) güncellenmeli; canlıya çıkmadan önce resmî listeyle karşılaştırılmalı (CHECKLIST-LAUNCH).
- **Kullanım:** checkout/adres formlarındaki İl ▾ / İlçe ▾ seçicileri ve sunucuda il–ilçe çapraz doğrulaması (`src/lib/locations.ts`).
